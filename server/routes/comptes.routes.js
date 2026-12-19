import { Router } from 'express';
import * as comptesController from '../controllers/comptes.controller.js';
import { exigerAuthentification, exigerRole } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { reglesCreationCompte, reglesListeComptes, reglesIdParam } from '../validators/comptes.validators.js';

const ROLE_ADMINISTRATEUR = 2;
const router = Router();

router.use(exigerAuthentification, exigerRole(ROLE_ADMINISTRATEUR));

router.get('/', reglesListeComptes, validate, comptesController.listerComptes);
router.post('/', reglesCreationCompte, validate, comptesController.creerCompte);
router.post('/:id/basculer-activation', reglesIdParam, validate, comptesController.basculerActivation);

export default router;
