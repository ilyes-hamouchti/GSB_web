import { body } from 'express-validator';
import { REGEX_MDP_FORT, MESSAGE_MDP_FAIBLE } from './reglesMotDePasse.js';

export const reglesConnexion = [
  body('email').isEmail().withMessage('Email invalide.').normalizeEmail(),
  body('mot_de_passe').isString().notEmpty().withMessage('Mot de passe requis.'),
];

export const reglesDemandeReinitialisation = [
  body('email').isEmail().withMessage('Email invalide.').normalizeEmail(),
];

export const reglesReinitialisation = [
  body('token').isString().isLength({ min: 10 }),
  body('nouveau_mot_de_passe').matches(REGEX_MDP_FORT).withMessage(MESSAGE_MDP_FAIBLE),
];

export const reglesModificationProfil = [
  body('nom').optional().isString().trim().isLength({ max: 100 }),
  body('prenom').optional().isString().trim().isLength({ max: 100 }),
];
