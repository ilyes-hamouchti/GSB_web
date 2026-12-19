import logger from '../utils/logger.js';

// Middleware d'erreurs centralisé : AUCUNE stack trace ni détail
// technique n'est jamais renvoyé au client, en particulier en
// production. Toute erreur est journalisée côté serveur uniquement.
export default function errorHandler(err, req, res, _next) {
  const estOperationnelle = err.estOperationnelle === true;
  const statusCode = estOperationnelle ? err.statusCode ?? 400 : 500;

  logger.error(err.message, {
    code: err.code,
    statusCode,
    path: req.path,
    method: req.method,
    stack: err.stack,
  });

  res.status(statusCode).json({
    erreur: estOperationnelle ? err.message : 'Une erreur interne est survenue.',
    code: err.code ?? 'ERREUR_INTERNE',
  });
}
