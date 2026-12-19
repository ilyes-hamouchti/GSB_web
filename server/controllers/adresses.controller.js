import pool, { executerEnTransaction } from '../db.js';
import AppError from '../utils/AppError.js';

// Carnet d'adresses du compte connecté (livraison/facturation).
// Une seule adresse par défaut par utilisateur : on la gère dans une transaction
// pour éviter qu'un accès concurrent laisse deux adresses « par défaut ».

export async function listerMesAdresses(req, res, next) {
  try {
    const [lignes] = await pool.execute(
      'SELECT * FROM adresse WHERE id_utilisateur = ? ORDER BY est_defaut DESC, id_adresse DESC',
      [req.utilisateur.id_utilisateur],
    );
    res.json(lignes);
  } catch (error) {
    next(error);
  }
}

export async function creerAdresse(req, res, next) {
  try {
    const {
      type_adresse: type = 'livraison',
      libelle = null,
      etablissement = null,
      adresse_ligne: ligne,
      code_postal: codePostal,
      ville,
      pays = 'France',
      est_defaut: estDefaut = false,
    } = req.body;

    const idUtilisateur = req.utilisateur.id_utilisateur;

    const idAdresse = await executerEnTransaction(async (connexion) => {
      // Première adresse du compte : elle devient automatiquement l'adresse par défaut.
      const [[{ total }]] = await connexion.execute(
        'SELECT COUNT(*) AS total FROM adresse WHERE id_utilisateur = ?',
        [idUtilisateur],
      );
      const doitEtreDefaut = estDefaut || total === 0;

      if (doitEtreDefaut) {
        await connexion.execute('UPDATE adresse SET est_defaut = 0 WHERE id_utilisateur = ?', [idUtilisateur]);
      }

      const [resultat] = await connexion.execute(
        `INSERT INTO adresse (id_utilisateur, type_adresse, libelle, etablissement, adresse_ligne, code_postal, ville, pays, est_defaut)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [idUtilisateur, type, libelle, etablissement, ligne, codePostal, ville, pays, doitEtreDefaut ? 1 : 0],
      );
      return resultat.insertId;
    });

    res.status(201).json({ id_adresse: idAdresse });
  } catch (error) {
    next(error);
  }
}

export async function definirAdresseParDefaut(req, res, next) {
  try {
    const idUtilisateur = req.utilisateur.id_utilisateur;
    const idAdresse = req.params.id;

    await executerEnTransaction(async (connexion) => {
      const [lignes] = await connexion.execute(
        'SELECT id_adresse FROM adresse WHERE id_adresse = ? AND id_utilisateur = ?',
        [idAdresse, idUtilisateur],
      );
      if (!lignes[0]) throw new AppError('Adresse introuvable.', 404, 'NON_TROUVE');

      await connexion.execute('UPDATE adresse SET est_defaut = 0 WHERE id_utilisateur = ?', [idUtilisateur]);
      await connexion.execute('UPDATE adresse SET est_defaut = 1 WHERE id_adresse = ?', [idAdresse]);
    });

    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function supprimerAdresse(req, res, next) {
  try {
    const [resultat] = await pool.execute(
      'DELETE FROM adresse WHERE id_adresse = ? AND id_utilisateur = ?',
      [req.params.id, req.utilisateur.id_utilisateur],
    );
    if (resultat.affectedRows === 0) throw new AppError('Adresse introuvable.', 404, 'NON_TROUVE');
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
