import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { exigerAuthentification } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { limiteurAuth } from '../middleware/rateLimiters.js';
import {
  reglesConnexion,
  reglesDemandeReinitialisation,
  reglesReinitialisation,
  reglesModificationProfil,
} from '../validators/auth.validators.js';

const router = Router();

// Pas d'inscription publique : conformément à la maquette
// ("Les accès sont créés par un administrateur GSB"), la création de
// compte se fait via POST /api/admin/comptes (routes admin, protégées).
router.post('/connexion', limiteurAuth, reglesConnexion, validate, authController.connexion);
router.post('/rafraichir', limiteurAuth, authController.rafraichir);
router.post('/deconnexion', authController.deconnexion);

router.post(
  '/mot-de-passe-oublie',
  limiteurAuth,
  reglesDemandeReinitialisation,
  validate,
  authController.demanderReinitialisation,
);
router.post(
  '/reinitialiser-mot-de-passe',
  limiteurAuth,
  reglesReinitialisation,
  validate,
  authController.reinitialiserMotDePasse,
);

router.get('/moi', exigerAuthentification, authController.profil);
router.patch(
  '/moi',
  exigerAuthentification,
  reglesModificationProfil,
  validate,
  authController.modifierProfil,
);

export default router;
