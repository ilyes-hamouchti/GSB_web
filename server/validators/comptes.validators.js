import { body, param, query } from 'express-validator';

const REGEX_MDP_FORT = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{12,}$/;

export const reglesCreationCompte = [
  body('email').isEmail().withMessage('Email invalide.').normalizeEmail(),
  body('mot_de_passe')
    .matches(REGEX_MDP_FORT)
    .withMessage('Mot de passe trop faible (12 caractères min., majuscule, minuscule, chiffre, caractère spécial).'),
  body('nom').optional().isString().trim().isLength({ max: 100 }),
  body('prenom').optional().isString().trim().isLength({ max: 100 }),
  body('id_role').isInt({ min: 1, max: 3 }).withMessage('Rôle invalide.'),
  body('id_profession').optional({ nullable: true }).isInt(),
];

export const reglesListeComptes = [
  query('recherche').optional().isString().trim().isLength({ max: 150 }),
  query('id_role').optional().isInt(),
  query('actif').optional().isBoolean(),
  query('page').optional().isInt({ min: 1 }),
  query('taille').optional().isInt({ min: 1, max: 100 }),
];

export const reglesIdParam = [param('id').isInt({ min: 1 })];
