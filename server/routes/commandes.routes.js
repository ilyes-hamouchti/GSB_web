import { Router } from 'express';
import * as commandesController from '../controllers/commandes.controller.js';
import { exigerAuthentification, exigerRole } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import {
  reglesCreationCommande,
  reglesIdParam,
  reglesListeCommandesAdmin,
  reglesModificationStatut,
} from '../validators/commandes.validators.js';

const ROLE_ADMINISTRATEUR = 2;
const router = Router();

router.use(exigerAuthentification);

// Routes /admin/* déclarées AVANT /:id, sinon Express interpréterait
// "admin" comme une valeur du paramètre :id.
router.get(
  '/admin/toutes',
  exigerRole(ROLE_ADMINISTRATEUR),
  reglesListeCommandesAdmin,
  validate,
  commandesController.listerToutesLesCommandes,
);
router.patch(
  '/admin/:id/statut',
  exigerRole(ROLE_ADMINISTRATEUR),
  reglesIdParam,
  reglesModificationStatut,
  validate,
  commandesController.modifierStatutCommande,
);

router.post('/', reglesCreationCommande, validate, commandesController.creerCommande);
router.get('/', commandesController.listerMesCommandes);
router.get('/:id', reglesIdParam, validate, commandesController.obtenirCommande);

export default router;
