import pool, { executerEnTransaction } from '../db.js';
import logger from '../utils/logger.js';

// Droit d'accès (art. 15 RGPD) : exporte toutes les données
// personnelles détenues sur l'utilisateur, dans un format structuré
// (JSON) — le frontend propose de le télécharger, éventuellement
// converti en PDF côté client.
export async function exporterMesDonnees(req, res, next) {
  try {
    const id = req.utilisateur.id_utilisateur;

    const [[utilisateur], adresses, commandes, avis, wishlist, consentements, notifications] = await Promise.all([
      pool.execute(
        'SELECT id_utilisateur, email, nom, prenom, date_creation, derniere_connexion, id_role, id_profession FROM utilisateur WHERE id_utilisateur = ?',
        [id],
      ).then(([lignes]) => lignes),
      pool.execute('SELECT * FROM adresse WHERE id_utilisateur = ?', [id]).then(([lignes]) => lignes),
      pool.execute(
        `SELECT co.id_commande, co.numero_commande, co.date_commande, s.libelle_statut
         FROM commande co JOIN statut_commande s ON s.id_statut = co.id_statut
         WHERE co.id_utilisateur = ?`,
        [id],
      ).then(([lignes]) => lignes),
      pool.execute('SELECT id_produit, note, commentaire, date_avis FROM avis WHERE id_utilisateur = ?', [id]).then(([lignes]) => lignes),
      pool.execute('SELECT id_produit, date_ajout FROM wishlist WHERE id_utilisateur = ?', [id]).then(([lignes]) => lignes),
      pool.execute('SELECT type_consentement, accepte, date_consentement FROM consentement_rgpd WHERE id_utilisateur = ?', [id]).then(([lignes]) => lignes),
      pool.execute('SELECT type_notification, message, date_creation FROM notification WHERE id_utilisateur = ?', [id]).then(([lignes]) => lignes),
    ]);

    res.setHeader('Content-Disposition', `attachment; filename="donnees-gsb-${id}.json"`);
    res.json({
      genere_le: new Date().toISOString(),
      utilisateur,
      adresses,
      commandes,
      avis,
      wishlist,
      consentements,
      notifications,
    });
  } catch (error) {
    next(error);
  }
}

// Droit à l'effacement (art. 17 RGPD). Les commandes passées sont
// conservées pour la durée légale de conservation comptable, mais le
// compte est ANONYMISÉ (plus aucune donnée identifiante) plutôt que
// supprimé physiquement, pour ne pas casser l'intégrité référentielle
// de l'historique de commandes déjà facturées.
export async function supprimerMonCompte(req, res, next) {
  try {
    const id = req.utilisateur.id_utilisateur;

    await executerEnTransaction(async (connexion) => {
      await connexion.execute(
        'INSERT INTO log_activite (id_utilisateur, action, details, adresse_ip) VALUES (?, ?, ?, ?)',
        [id, 'compte_supprime_rgpd', 'demande de droit à l\'effacement', req.ip],
      );

      await connexion.execute('DELETE FROM adresse WHERE id_utilisateur = ?', [id]);
      await connexion.execute('DELETE FROM wishlist WHERE id_utilisateur = ?', [id]);
      await connexion.execute(
        'DELETE pl FROM panier_ligne pl JOIN panier p ON p.id_panier = pl.id_panier WHERE p.id_utilisateur = ?',
        [id],
      );
      await connexion.execute('DELETE FROM panier WHERE id_utilisateur = ?', [id]);
      await connexion.execute('DELETE FROM avis WHERE id_utilisateur = ?', [id]);
      await connexion.execute('DELETE FROM notification WHERE id_utilisateur = ?', [id]);

      const emailAnonymise = `compte-supprime-${id}@anonymise.invalide`;
      const motDePasseInutilisable = `supprime-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      await connexion.execute(
        `UPDATE utilisateur
         SET email = ?, mot_de_passe_hache = ?, nom = NULL, prenom = NULL, actif = 0
         WHERE id_utilisateur = ?`,
        [emailAnonymise, motDePasseInutilisable, id],
      );
    });

    res.clearCookie('refresh_token');
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function enregistrerConsentement(req, res, next) {
  try {
    const { type_consentement: typeConsentement, accepte, identifiant_anonyme: identifiantAnonyme } = req.body;
    const idUtilisateur = req.utilisateur?.id_utilisateur ?? null;

    if (!idUtilisateur && !identifiantAnonyme) {
      logger.warn('Consentement RGPD sans utilisateur ni identifiant anonyme');
    }

    await pool.execute(
      `INSERT INTO consentement_rgpd (id_utilisateur, identifiant_anonyme, type_consentement, accepte, adresse_ip)
       VALUES (?, ?, ?, ?, ?)`,
      [idUtilisateur, identifiantAnonyme ?? null, typeConsentement, accepte ? 1 : 0, req.ip],
    );

    res.status(201).send();
  } catch (error) {
    next(error);
  }
}
