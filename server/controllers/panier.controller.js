import pool from '../db.js';
import AppError from '../utils/AppError.js';

async function obtenirOuCreerPanier(idUtilisateur) {
  const [lignes] = await pool.execute('SELECT id_panier FROM panier WHERE id_utilisateur = ?', [idUtilisateur]);
  if (lignes[0]) return lignes[0].id_panier;

  const [resultat] = await pool.execute('INSERT INTO panier (id_utilisateur) VALUES (?)', [idUtilisateur]);
  return resultat.insertId;
}

// Panier persistant côté serveur pour un compte connecté (le frontend
// garde en plus un panier localStorage pour les visiteurs non connectés).
export async function obtenirPanier(req, res, next) {
  try {
    const idPanier = await obtenirOuCreerPanier(req.utilisateur.id_utilisateur);
    const [lignes] = await pool.execute(
      `SELECT pl.id_produit, pl.quantite, p.nom_produit, p.prix_ht, p.taux_tva, p.quantite_stock, p.image_produit
       FROM panier_ligne pl JOIN produit p ON p.id_produit = pl.id_produit
       WHERE pl.id_panier = ?`,
      [idPanier],
    );
    res.json({ id_panier: idPanier, lignes });
  } catch (error) {
    next(error);
  }
}

export async function definirLigne(req, res, next) {
  try {
    const { quantite } = req.body;
    const idProduit = req.params.idProduit;
    const idPanier = await obtenirOuCreerPanier(req.utilisateur.id_utilisateur);

    if (quantite <= 0) {
      await pool.execute('DELETE FROM panier_ligne WHERE id_panier = ? AND id_produit = ?', [idPanier, idProduit]);
      return res.status(204).send();
    }

    const [produit] = await pool.execute('SELECT id_produit FROM produit WHERE id_produit = ? AND actif = 1', [idProduit]);
    if (!produit[0]) throw new AppError('Produit introuvable.', 404, 'NON_TROUVE');

    await pool.execute(
      `INSERT INTO panier_ligne (id_panier, id_produit, quantite) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE quantite = VALUES(quantite)`,
      [idPanier, idProduit, quantite],
    );
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}

export async function viderPanier(req, res, next) {
  try {
    const idPanier = await obtenirOuCreerPanier(req.utilisateur.id_utilisateur);
    await pool.execute('DELETE FROM panier_ligne WHERE id_panier = ?', [idPanier]);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
