import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import pool from '../db.js';
import AppError from '../utils/AppError.js';
import logger from '../utils/logger.js';
import { genererAccessToken, genererRefreshToken, verifierRefreshToken } from '../utils/jwt.js';

const MAX_TENTATIVES = 5;
const DUREE_VERROUILLAGE_MINUTES = 15;

// Message volontairement générique (exigence AUTH-04 vue sur la
// maquette de connexion) : on ne révèle jamais si c'est l'email ou le
// mot de passe qui est incorrect, ni si le compte existe.
const MESSAGE_ECHEC_GENERIQUE = 'Identifiants incorrects.';

// Hash bcrypt « factice » utilisé quand l'email n'existe pas, pour que
// bcrypt.compare() soit TOUJOURS exécuté (même travail, même durée)
// que l'email existe ou non. Sans ça, une requête sur un email inconnu
// répond en quelques millisecondes (un SELECT) alors qu'une requête
// sur un email existant attend ~100 ms (le coût de bcrypt) : un
// attaquant peut deviner quels emails ont un compte rien qu'en
// mesurant le temps de réponse, malgré le message d'erreur identique.
// Trouvé lors de la relecture de sécurité du 19/12/2026.
const HACHE_FACTICE_PROMESSE = bcrypt.hash(crypto.randomBytes(32).toString('hex'), 12);

async function enregistrerLog(idUtilisateur, action, details, req) {
  try {
    await pool.execute(
      'INSERT INTO log_activite (id_utilisateur, action, details, adresse_ip) VALUES (?, ?, ?, ?)',
      [idUtilisateur, action, details ?? null, req.ip],
    );
  } catch (error) {
    // Un échec de journalisation ne doit jamais faire échouer la requête.
    logger.error("Échec de l'écriture du journal d'activité", { error: error.message });
  }
}

export async function connexion(req, res, next) {
  try {
    const { email, mot_de_passe: motDePasse } = req.body;

    const [lignes] = await pool.execute(
      `SELECT id_utilisateur, email, mot_de_passe_hache, nom, prenom, actif, id_role,
              tentatives_echouees, verrouille_jusqu_a
       FROM utilisateur WHERE email = ?`,
      [email],
    );
    const utilisateur = lignes[0];

    if (!utilisateur) {
      // Même travail qu'une comparaison réelle, pour ne pas laisser le
      // temps de réponse révéler que cet email n'a pas de compte.
      await bcrypt.compare(motDePasse, await HACHE_FACTICE_PROMESSE);
      await enregistrerLog(null, 'connexion_echouee', `email inconnu`, req);
      throw new AppError(MESSAGE_ECHEC_GENERIQUE, 401, 'IDENTIFIANTS_INVALIDES');
    }

    if (utilisateur.verrouille_jusqu_a && new Date(utilisateur.verrouille_jusqu_a) > new Date()) {
      throw new AppError(
        `Compte temporairement bloqué suite à plusieurs échecs. Réessaie dans quelques minutes.`,
        423,
        'COMPTE_VERROUILLE',
      );
    }

    if (!utilisateur.actif) {
      // Même message que des identifiants invalides : on ne révèle pas
      // qu'un compte avec cet email existe mais est désactivé.
      await enregistrerLog(utilisateur.id_utilisateur, 'connexion_echouee', 'compte désactivé', req);
      throw new AppError(MESSAGE_ECHEC_GENERIQUE, 401, 'IDENTIFIANTS_INVALIDES');
    }

    const motDePasseValide = await bcrypt.compare(motDePasse, utilisateur.mot_de_passe_hache);

    if (!motDePasseValide) {
      const nouvellesTentatives = utilisateur.tentatives_echouees + 1;
      const verrouille = nouvellesTentatives >= MAX_TENTATIVES;

      await pool.execute(
        `UPDATE utilisateur SET tentatives_echouees = ?,
           verrouille_jusqu_a = ?
         WHERE id_utilisateur = ?`,
        [
          verrouille ? 0 : nouvellesTentatives,
          verrouille ? new Date(Date.now() + DUREE_VERROUILLAGE_MINUTES * 60 * 1000) : null,
          utilisateur.id_utilisateur,
        ],
      );
      await enregistrerLog(utilisateur.id_utilisateur, 'connexion_echouee', 'mot de passe incorrect', req);

      if (verrouille) {
        throw new AppError(
          `Trop de tentatives : compte bloqué ${DUREE_VERROUILLAGE_MINUTES} minutes.`,
          423,
          'COMPTE_VERROUILLE',
        );
      }
      throw new AppError(MESSAGE_ECHEC_GENERIQUE, 401, 'IDENTIFIANTS_INVALIDES');
    }

    // Connexion réussie : on réinitialise le compteur d'échecs.
    await pool.execute(
      `UPDATE utilisateur SET tentatives_echouees = 0, verrouille_jusqu_a = NULL, derniere_connexion = NOW()
       WHERE id_utilisateur = ?`,
      [utilisateur.id_utilisateur],
    );
    await enregistrerLog(utilisateur.id_utilisateur, 'connexion_reussie', null, req);

    const accessToken = genererAccessToken(utilisateur);
    const refreshToken = genererRefreshToken(utilisateur);

    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      accessToken,
      utilisateur: {
        id_utilisateur: utilisateur.id_utilisateur,
        email: utilisateur.email,
        nom: utilisateur.nom,
        prenom: utilisateur.prenom,
        id_role: utilisateur.id_role,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function rafraichir(req, res, next) {
  try {
    const token = req.cookies?.refresh_token;
    if (!token) throw new AppError('Session absente.', 401, 'NON_AUTHENTIFIE');

    const payload = verifierRefreshToken(token);
    const [lignes] = await pool.execute(
      'SELECT id_utilisateur, id_role, actif FROM utilisateur WHERE id_utilisateur = ?',
      [payload.sub],
    );
    const utilisateur = lignes[0];
    if (!utilisateur || !utilisateur.actif) {
      throw new AppError('Session invalide.', 401, 'NON_AUTHENTIFIE');
    }

    res.json({ accessToken: genererAccessToken(utilisateur) });
  } catch {
    next(new AppError('Session invalide ou expirée.', 401, 'NON_AUTHENTIFIE'));
  }
}

export async function deconnexion(req, res) {
  res.clearCookie('refresh_token');
  res.status(204).send();
}

export async function profil(req, res, next) {
  try {
    const [lignes] = await pool.execute(
      `SELECT id_utilisateur, email, nom, prenom, id_role, id_profession, date_creation
       FROM utilisateur WHERE id_utilisateur = ?`,
      [req.utilisateur.id_utilisateur],
    );
    if (!lignes[0]) throw new AppError('Utilisateur introuvable.', 404, 'NON_TROUVE');
    res.json(lignes[0]);
  } catch (error) {
    next(error);
  }
}

// Droit de rectification RGPD : l'utilisateur modifie ses propres
// données personnelles (hors email, rôle, mot de passe : routes dédiées).
export async function modifierProfil(req, res, next) {
  try {
    const { nom, prenom } = req.body;
    await pool.execute('UPDATE utilisateur SET nom = ?, prenom = ? WHERE id_utilisateur = ?', [
      nom ?? null,
      prenom ?? null,
      req.utilisateur.id_utilisateur,
    ]);
    await enregistrerLog(req.utilisateur.id_utilisateur, 'profil_modifie', null, req);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

// Toujours répondre pareil, que l'email existe ou non, pour ne pas
// révéler quels emails sont enregistrés (même logique que AUTH-04).
export async function demanderReinitialisation(req, res, next) {
  try {
    const { email } = req.body;
    const [lignes] = await pool.execute('SELECT id_utilisateur FROM utilisateur WHERE email = ?', [email]);

    if (lignes[0]) {
      const token = crypto.randomBytes(32).toString('hex');
      const expiration = new Date(Date.now() + 60 * 60 * 1000); // 1h
      await pool.execute(
        'UPDATE utilisateur SET token_reset_mdp = ?, token_reset_expiration = ? WHERE id_utilisateur = ?',
        [token, expiration, lignes[0].id_utilisateur],
      );
      // Dans une vraie mise en prod : envoi d'un email avec le lien de
      // réinitialisation contenant ce token. Hors périmètre de la démo.
      logger.info('Token de réinitialisation généré (envoi email hors périmètre démo)');
    }

    res.json({ message: 'Si cet email existe, un lien de réinitialisation a été envoyé.' });
  } catch (error) {
    next(error);
  }
}

export async function reinitialiserMotDePasse(req, res, next) {
  try {
    const { token, nouveau_mot_de_passe: nouveauMotDePasse } = req.body;

    const [lignes] = await pool.execute(
      'SELECT id_utilisateur FROM utilisateur WHERE token_reset_mdp = ? AND token_reset_expiration > NOW()',
      [token],
    );
    const utilisateur = lignes[0];
    if (!utilisateur) throw new AppError('Lien de réinitialisation invalide ou expiré.', 400, 'TOKEN_INVALIDE');

    const hache = await bcrypt.hash(nouveauMotDePasse, 12);
    await pool.execute(
      `UPDATE utilisateur
       SET mot_de_passe_hache = ?, token_reset_mdp = NULL, token_reset_expiration = NULL,
           tentatives_echouees = 0, verrouille_jusqu_a = NULL, doit_changer_mdp = 0
       WHERE id_utilisateur = ?`,
      [hache, utilisateur.id_utilisateur],
    );
    await enregistrerLog(utilisateur.id_utilisateur, 'mot_de_passe_reinitialise', null, req);

    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
