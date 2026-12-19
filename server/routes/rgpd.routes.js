import { Router } from 'express';
import * as rgpdController from '../controllers/rgpd.controller.js';
import { exigerAuthentification, authentificationOptionnelle } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { reglesConsentement } from '../validators/rgpd.validators.js';

const router = Router();

// Le consentement cookies peut être posé par un visiteur anonyme, mais
// doit être rattaché au compte quand la personne est déjà connectée
// (authentification optionnelle : ne bloque jamais la requête).
router.post('/consentement', authentificationOptionnelle, reglesConsentement, validate, rgpdController.enregistrerConsentement);

router.get('/export', exigerAuthentification, rgpdController.exporterMesDonnees);
router.delete('/compte', exigerAuthentification, rgpdController.supprimerMonCompte);

export default router;
