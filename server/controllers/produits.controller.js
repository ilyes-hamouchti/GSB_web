import pool from '../db.js';
import AppError from '../utils/AppError.js';

const TRIS = {
  nom_asc: 'p.nom_produit ASC',
  nom_desc: 'p.nom_produit DESC',
  prix_asc: 'p.prix_ht ASC',
  prix_desc: 'p.prix_ht DESC',
  recent: 'p.date_ajout DESC',
};

// Catalogue public : recherche full-text simple, filtres, tri, pagination.
// Visible de tous (pas besoin d'être connecté), comme le montre la maquette.
export async function listerProduits(req, res, next) {
  try {
    const page = Number(req.query.page ?? 1);
    const taille = Math.min(Number(req.query.taille ?? 20), 100);
    const offset = (page - 1) * taille;

    const conditions = ['p.actif = 1'];
    const parametres = [];

    if (req.query.recherche) {
      conditions.push('MATCH(p.nom_produit, p.description_produit) AGAINST (? IN NATURAL LANGUAGE MODE)');
      parametres.push(req.query.recherche);
    }
    if (req.query.id_categorie) {
      conditions.push('p.id_categorie = ?');
      parametres.push(req.query.id_categorie);
    }
    if (req.query.id_fournisseur) {
      conditions.push('p.id_fournisseur = ?');
      parametres.push(req.query.id_fournisseur);
    }
    if (req.query.disponible === 'true') {
      conditions.push('p.quantite_stock > 0');
    }

    const clauseOu = `WHERE ${conditions.join(' AND ')}`;
    const ordre = TRIS[req.query.tri] ?? TRIS.nom_asc;

    const [lignes] = await pool.query(
      `SELECT p.id_produit, p.nom_produit, p.description_produit, p.image_produit, p.prix_ht, p.taux_tva,
              p.quantite_stock, p.statut, p.id_categorie, c.libelle_categorie, p.id_fournisseur
       FROM produit p
       JOIN categorie c ON c.id_categorie = p.id_categorie
       ${clauseOu}
       ORDER BY ${ordre}
       LIMIT ? OFFSET ?`,
      [...parametres, taille, offset],
    );
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM produit p ${clauseOu}`,
      parametres,
    );

    res.json({ donnees: lignes, total, page, taille });
  } catch (error) {
    next(error);
  }
}

export async function obtenirProduit(req, res, next) {
  try {
    const [lignes] = await pool.execute(
      `SELECT p.*, c.libelle_categorie, f.raison_sociale
       FROM produit p
       JOIN categorie c ON c.id_categorie = p.id_categorie
       JOIN fournisseur f ON f.id_fournisseur = p.id_fournisseur
       WHERE p.id_produit = ? AND p.actif = 1`,
      [req.params.id],
    );
    if (!lignes[0]) throw new AppError('Produit introuvable.', 404, 'NON_TROUVE');

    const [avis] = await pool.execute(
      `SELECT a.note, a.commentaire, a.date_avis, u.prenom, u.nom
       FROM avis a JOIN utilisateur u ON u.id_utilisateur = a.id_utilisateur
       WHERE a.id_produit = ? AND a.statut_moderation = 'approuve'
       ORDER BY a.date_avis DESC LIMIT 20`,
      [req.params.id],
    );

    res.json({ ...lignes[0], avis });
  } catch (error) {
    next(error);
  }
}

export async function creerProduit(req, res, next) {
  try {
    const { nom_produit: nom, description_produit: description, image_produit: image, prix_ht: prixHt, taux_tva: tauxTva, quantite_stock: stock, id_categorie: idCategorie, id_fournisseur: idFournisseur } = req.body;

    const [resultat] = await pool.execute(
      `INSERT INTO produit (nom_produit, description_produit, image_produit, prix_ht, taux_tva, quantite_stock, actif, statut, id_categorie, id_fournisseur)
       VALUES (?, ?, ?, ?, ?, ?, 1, 'Disponible', ?, ?)`,
      [nom, description ?? null, image ?? null, prixHt, tauxTva, stock, idCategorie, idFournisseur],
    );

    res.status(201).json({ id_produit: resultat.insertId });
  } catch (error) {
    next(error);
  }
}

export async function modifierProduit(req, res, next) {
  try {
    const champsAutorises = [
      'nom_produit', 'description_produit', 'image_produit', 'prix_ht', 'taux_tva', 'quantite_stock', 'id_categorie', 'id_fournisseur', 'statut',
    ];
    const champsAMettreAJour = Object.entries(req.body).filter(([cle]) => champsAutorises.includes(cle));
    if (champsAMettreAJour.length === 0) {
      throw new AppError('Aucun champ valide à mettre à jour.', 400, 'VALIDATION');
    }

    const assignations = champsAMettreAJour.map(([cle]) => `${cle} = ?`).join(', ');
    const valeurs = champsAMettreAJour.map(([, valeur]) => valeur);

    const [resultat] = await pool.execute(
      `UPDATE produit SET ${assignations} WHERE id_produit = ?`,
      [...valeurs, req.params.id],
    );
    if (resultat.affectedRows === 0) throw new AppError('Produit introuvable.', 404, 'NON_TROUVE');

    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

// Désactivation logique (jamais de suppression physique d'un produit
// déjà commandé : casserait l'historique des commandes passées).
export async function desactiverProduit(req, res, next) {
  try {
    const [resultat] = await pool.execute('UPDATE produit SET actif = 0 WHERE id_produit = ?', [req.params.id]);
    if (resultat.affectedRows === 0) throw new AppError('Produit introuvable.', 404, 'NON_TROUVE');
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
