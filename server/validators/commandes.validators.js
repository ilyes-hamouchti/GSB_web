import { body, param, query } from 'express-validator';

export const reglesCreationCommande = [
  body('id_adresse').optional({ nullable: true }).isInt({ min: 1 }),
  body('code_promo').optional({ nullable: true }).isString().trim().isLength({ max: 30 }),
];

export const reglesIdParam = [param('id').isInt({ min: 1 })];

export const reglesListeCommandesAdmin = [
  query('id_statut').optional().isInt(),
  query('recherche').optional().isString().trim().isLength({ max: 150 }),
];

export const reglesModificationStatut = [body('id_statut').isInt({ min: 1, max: 6 })];
