import { body } from 'express-validator';

// Règle de complexité imposée par le cahier des charges : au moins
// 12 caractères, majuscule, minuscule, chiffre, caractère spécial.
const REGEX_MDP_FORT = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,}$/;

export const reglesConnexion = [
  body('email').isEmail().withMessage('Email invalide.').normalizeEmail(),
  body('mot_de_passe').isString().notEmpty().withMessage('Mot de passe requis.'),
];

export const reglesDemandeReinitialisation = [
  body('email').isEmail().withMessage('Email invalide.').normalizeEmail(),
];

export const reglesReinitialisation = [
  body('token').isString().isLength({ min: 10 }),
  body('nouveau_mot_de_passe')
    .matches(REGEX_MDP_FORT)
    .withMessage('Le mot de passe doit faire au moins 12 caractères et contenir majuscule, minuscule, chiffre et caractère spécial.'),
];

export const reglesCreationCompte = [
  body('email').isEmail().withMessage('Email invalide.').normalizeEmail(),
  body('mot_de_passe')
    .matches(REGEX_MDP_FORT)
    .withMessage('Le mot de passe doit faire au moins 12 caractères et contenir majuscule, minuscule, chiffre et caractère spécial.'),
  body('nom').optional().isString().trim().isLength({ max: 100 }),
  body('prenom').optional().isString().trim().isLength({ max: 100 }),
  body('id_role').isInt({ min: 1, max: 3 }).withMessage('Rôle invalide.'),
  body('id_profession').optional({ nullable: true }).isInt(),
];

export const reglesModificationProfil = [
  body('nom').optional().isString().trim().isLength({ max: 100 }),
  body('prenom').optional().isString().trim().isLength({ max: 100 }),
];
