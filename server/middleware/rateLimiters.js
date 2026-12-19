import rateLimit from 'express-rate-limit';

// Limite générale, appliquée à toute l'API.
export const limiteurGlobal = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { erreur: 'Trop de requêtes, réessaie plus tard.', code: 'TROP_DE_REQUETES' },
});

// Limite stricte sur les routes d'authentification (anti brute-force),
// en plus du blocage de compte après 5 échecs géré en base de données.
export const limiteurAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { erreur: 'Trop de tentatives, réessaie plus tard.', code: 'TROP_DE_TENTATIVES' },
});
