import { body, param } from 'express-validator';

export const reglesLignePanier = [
  param('idProduit').isInt({ min: 1 }),
  body('quantite').isInt({ min: 0, max: 999 }),
];
