import { Router } from 'express';
import * as panierController from '../controllers/panier.controller.js';
import { exigerAuthentification } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { reglesLignePanier } from '../validators/panier.validators.js';

const router = Router();

router.use(exigerAuthentification);

router.get('/', panierController.obtenirPanier);
router.put('/:idProduit', reglesLignePanier, validate, panierController.definirLigne);
router.delete('/', panierController.viderPanier);

export default router;
