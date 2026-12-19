import { body, param } from 'express-validator';

export const reglesCreationAdresse = [
  body('type_adresse').optional().isIn(['livraison', 'facturation']),
  body('libelle').optional().isString().trim().isLength({ max: 100 }),
  body('etablissement').optional().isString().trim().isLength({ max: 150 }),
  body('adresse_ligne').trim().notEmpty().isLength({ max: 255 }),
  body('code_postal').trim().matches(/^\d{5}$/).withMessage('Code postal français à 5 chiffres attendu.'),
  body('ville').trim().notEmpty().isLength({ max: 100 }),
  body('pays').optional().isString().trim().isLength({ max: 100 }),
  body('est_defaut').optional().isBoolean(),
];

export const reglesIdAdresse = [
  param('id').isInt().withMessage('Identifiant invalide.'),
];
