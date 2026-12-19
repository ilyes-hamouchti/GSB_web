import bcrypt from 'bcrypt';
import pool from '../db.js';
import AppError from '../utils/AppError.js';

const COLONNES_PUBLIQUES = `id_utilisateur, email, nom, prenom, actif, id_role, id_profession, date_creation, derniere_connexion`;

// Création d'un compte par un administrateur (pas d'auto-inscription,
// conformément à la maquette "Gestion des comptes").
export async function creerCompte(req, res, next) {
  try {
    const { email, mot_de_passe: motDePasse, nom, prenom, id_role: idRole, id_profession: idProfession } = req.body;

    const [existe] = await pool.execute('SELECT id_utilisateur FROM utilisateur WHERE email = ?', [email]);
    if (existe[0]) throw new AppError('Un compte existe déjà avec cet email.', 409, 'EMAIL_DEJA_UTILISE');

    const hache = await bcrypt.hash(motDePasse, 12);
    const [resultat] = await pool.execute(
      `INSERT INTO utilisateur (email, mot_de_passe_hache, nom, prenom, id_role, id_profession, doit_changer_mdp, actif)
       VALUES (?, ?, ?, ?, ?, ?, 1, 1)`,
      [email, hache, nom ?? null, prenom ?? null, idRole, idProfession ?? null],
    );

    await pool.execute(
      'INSERT INTO log_activite (id_utilisateur, action, details, adresse_ip) VALUES (?, ?, ?, ?)',
      [req.utilisateur.id_utilisateur, 'compte_cree', `nouveau compte #${resultat.insertId}`, req.ip],
    );

    res.status(201).json({ id_utilisateur: resultat.insertId });
  } catch (error) {
    // Filet de sécurité derrière la vérification préalable : si deux
    // créations concurrentes passent toutes les deux le SELECT ci-dessus,
    // la contrainte UNIQUE sur `email` (voir database/07_...) fait échouer
    // la seconde avec ER_DUP_ENTRY plutôt que de créer un doublon.
    if (error?.code === 'ER_DUP_ENTRY') {
      return next(new AppError('Un compte existe déjà avec cet email.', 409, 'EMAIL_DEJA_UTILISE'));
    }
    next(error);
  }
}

export async function listerComptes(req, res, next) {
  try {
    const page = Number(req.query.page ?? 1);
    const taille = Math.min(Number(req.query.taille ?? 20), 100);
    const offset = (page - 1) * taille;

    const conditions = [];
    const parametres = [];

    if (req.query.recherche) {
      conditions.push('(email LIKE ? OR nom LIKE ? OR prenom LIKE ?)');
      const motif = `%${req.query.recherche}%`;
      parametres.push(motif, motif, motif);
    }
    if (req.query.id_role) {
      conditions.push('id_role = ?');
      parametres.push(req.query.id_role);
    }
    if (req.query.actif !== undefined) {
      conditions.push('actif = ?');
      parametres.push(req.query.actif === 'true' ? 1 : 0);
    }

    const clauseOu = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [lignes] = await pool.query(
      `SELECT ${COLONNES_PUBLIQUES} FROM utilisateur ${clauseOu} ORDER BY date_creation DESC LIMIT ? OFFSET ?`,
      [...parametres, taille, offset],
    );
    const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM utilisateur ${clauseOu}`, parametres);

    res.json({ donnees: lignes, total, page, taille });
  } catch (error) {
    next(error);
  }
}

export async function basculerActivation(req, res, next) {
  try {
    const { id } = req.params;
    const [lignes] = await pool.execute('SELECT actif FROM utilisateur WHERE id_utilisateur = ?', [id]);
    if (!lignes[0]) throw new AppError('Compte introuvable.', 404, 'NON_TROUVE');

    const nouvelEtat = lignes[0].actif ? 0 : 1;
    await pool.execute('UPDATE utilisateur SET actif = ? WHERE id_utilisateur = ?', [nouvelEtat, id]);
    await pool.execute(
      'INSERT INTO log_activite (id_utilisateur, action, details, adresse_ip) VALUES (?, ?, ?, ?)',
      [req.utilisateur.id_utilisateur, nouvelEtat ? 'compte_active' : 'compte_desactive', `compte #${id}`, req.ip],
    );

    res.json({ actif: Boolean(nouvelEtat) });
  } catch (error) {
    next(error);
  }
}
