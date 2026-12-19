import { Router } from 'express';
import { exigerAuthentification } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { reglesCreationAdresse, reglesIdAdresse } from '../validators/adresses.validators.js';
import {
  listerMesAdresses,
  creerAdresse,
  definirAdresseParDefaut,
  supprimerAdresse,
} from '../controllers/adresses.controller.js';

const router = Router();

router.use(exigerAuthentification);

router.get('/', listerMesAdresses);
router.post('/', reglesCreationAdresse, validate, creerAdresse);
router.patch('/:id/defaut', reglesIdAdresse, validate, definirAdresseParDefaut);
router.delete('/:id', reglesIdAdresse, validate, supprimerAdresse);

export default router;
