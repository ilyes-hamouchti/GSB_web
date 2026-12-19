import { Router } from 'express';
import * as produitsController from '../controllers/produits.controller.js';
import { exigerAuthentification, exigerRole } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  reglesListeProduits,
  reglesIdParam,
  reglesCreationProduit,
  reglesModificationProduit,
} from '../validators/produits.validators.js';

const ROLE_ADMINISTRATEUR = 2;
const router = Router();

// Catalogue public (pas d'authentification requise).
router.get('/', reglesListeProduits, validate, produitsController.listerProduits);
router.get('/:id', reglesIdParam, validate, produitsController.obtenirProduit);

// Gestion réservée aux administrateurs.
router.post(
  '/',
  exigerAuthentification,
  exigerRole(ROLE_ADMINISTRATEUR),
  reglesCreationProduit,
  validate,
  produitsController.creerProduit,
);
router.patch(
  '/:id',
  exigerAuthentification,
  exigerRole(ROLE_ADMINISTRATEUR),
  reglesIdParam,
  reglesModificationProduit,
  validate,
  produitsController.modifierProduit,
);
router.post(
  '/:id/desactiver',
  exigerAuthentification,
  exigerRole(ROLE_ADMINISTRATEUR),
  reglesIdParam,
  validate,
  produitsController.desactiverProduit,
);

export default router;
