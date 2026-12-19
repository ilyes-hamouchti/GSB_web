import { validationResult } from 'express-validator';
import AppError from '../utils/AppError.js';

// À placer après un tableau de règles express-validator : transforme
// les erreurs de validation en réponse 400 propre et uniforme.
export default function validate(req, res, next) {
  const resultat = validationResult(req);
  if (resultat.isEmpty()) return next();

  const premiere = resultat.array({ onlyFirstError: true })[0];
  next(new AppError(`Donnée invalide : ${premiere.path}`, 400, 'VALIDATION'));
}
