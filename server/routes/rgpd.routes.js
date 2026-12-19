import { Router } from 'express';
import * as rgpdController from '../controllers/rgpd.controller.js';
import { exigerAuthentification } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { reglesConsentement } from '../validators/rgpd.validators.js';

const router = Router();

// Le consentement cookies peut être posé par un visiteur anonyme.
router.post('/consentement', reglesConsentement, validate, rgpdController.enregistrerConsentement);

router.get('/export', exigerAuthentification, rgpdController.exporterMesDonnees);
router.delete('/compte', exigerAuthentification, rgpdController.supprimerMonCompte);

export default router;
