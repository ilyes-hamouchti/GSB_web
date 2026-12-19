import { body, param, query } from 'express-validator';

export const reglesListeProduits = [
  query('recherche').optional().isString().trim().isLength({ max: 150 }),
  query('id_categorie').optional().isInt(),
  query('id_fournisseur').optional().isInt(),
  query('disponible').optional().isBoolean(),
  query('tri').optional().isIn(['nom_asc', 'nom_desc', 'prix_asc', 'prix_desc', 'recent']),
  query('page').optional().isInt({ min: 1 }),
  query('taille').optional().isInt({ min: 1, max: 100 }),
];

export const reglesIdParam = [param('id').isInt({ min: 1 })];

export const reglesCreationProduit = [
  body('nom_produit').isString().trim().isLength({ min: 2, max: 150 }),
  body('description_produit').optional({ nullable: true }).isString().trim(),
  body('image_produit').optional({ nullable: true }).isString().trim().isLength({ max: 255 }),
  body('prix_ht').isFloat({ min: 0 }),
  body('taux_tva').isFloat({ min: 0, max: 100 }),
  body('quantite_stock').isInt({ min: 0 }),
  body('id_categorie').isInt({ min: 1 }),
  body('id_fournisseur').isInt({ min: 1 }),
];

export const reglesModificationProduit = reglesCreationProduit.map((regle) => regle.optional());
