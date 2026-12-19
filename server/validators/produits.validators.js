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

// Important : ces règles sont réécrites indépendamment de
// `reglesCreationProduit`, plutôt que dérivées par
// `reglesCreationProduit.map((r) => r.optional())`. Ce dernier paraît
// naturel mais est faux : les `ValidationChain` d'express-validator sont
// mutables et `.optional()` modifie l'objet en place (il ne renvoie pas
// une copie). `reglesCreationProduit` et `reglesModificationProduit`
// auraient alors partagé les MÊMES instances, et rendre l'une optionnelle
// aurait aussi rendu l'autre optionnelle : la création de produit aurait
// silencieusement accepté un corps vide. Vérifié empiriquement pendant
// la relecture de sécurité du 19/12/2026.
export const reglesModificationProduit = [
  body('nom_produit').optional().isString().trim().isLength({ min: 2, max: 150 }),
  body('description_produit').optional({ nullable: true }).isString().trim(),
  body('image_produit').optional({ nullable: true }).isString().trim().isLength({ max: 255 }),
  body('prix_ht').optional().isFloat({ min: 0 }),
  body('taux_tva').optional().isFloat({ min: 0, max: 100 }),
  body('quantite_stock').optional().isInt({ min: 0 }),
  body('id_categorie').optional().isInt({ min: 1 }),
  body('id_fournisseur').optional().isInt({ min: 1 }),
  // `statut` est un varchar libre en base (pas d'ENUM dans le schéma
  // d'origine) ; on borne juste la longueur plutôt que d'inventer des
  // valeurs non utilisées ailleurs dans le projet.
  body('statut').optional().isString().trim().isLength({ max: 50 }),
];
