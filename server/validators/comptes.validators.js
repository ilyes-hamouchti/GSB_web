import { body, param, query } from 'express-validator';
import { REGEX_MDP_FORT, MESSAGE_MDP_FAIBLE } from './reglesMotDePasse.js';

export const reglesCreationCompte = [
  body('email').isEmail().withMessage('Email invalide.').normalizeEmail(),
  body('mot_de_passe').matches(REGEX_MDP_FORT).withMessage(MESSAGE_MDP_FAIBLE),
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
