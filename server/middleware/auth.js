import { verifierAccessToken } from '../utils/jwt.js';
import AppError from '../utils/AppError.js';

// Vérifie le JWT d'accès transmis dans l'en-tête Authorization.
export function exigerAuthentification(req, res, next) {
  const enTete = req.headers.authorization;
  if (!enTete?.startsWith('Bearer ')) {
    return next(new AppError('Authentification requise.', 401, 'NON_AUTHENTIFIE'));
  }

  try {
    const payload = verifierAccessToken(enTete.slice('Bearer '.length));
    req.utilisateur = { id_utilisateur: payload.sub, id_role: payload.role };
    next();
  } catch {
    next(new AppError('Session invalide ou expirée.', 401, 'TOKEN_INVALIDE'));
  }
}

// Authentification optionnelle : si un token Bearer valide est fourni,
// `req.utilisateur` est renseigné (comme exigerAuthentification) ; sinon
// la requête continue normalement sans utilisateur (pas d'erreur). Sert
// pour une route accessible aux visiteurs anonymes qui doit malgré tout
// savoir si la personne est connectée — ex. POST /api/rgpd/consentement,
// qui doit lier le consentement au compte quand il y en a un, sans
// jamais bloquer un visiteur anonyme qui n'en a pas.
export function authentificationOptionnelle(req, res, next) {
  const enTete = req.headers.authorization;
  if (!enTete?.startsWith('Bearer ')) return next();

  try {
    const payload = verifierAccessToken(enTete.slice('Bearer '.length));
    req.utilisateur = { id_utilisateur: payload.sub, id_role: payload.role };
  } catch {
    // Token absent, expiré ou invalide : on continue en visiteur anonyme
    // plutôt que de bloquer une route qui leur est explicitement ouverte.
  }
  next();
}

// Vérifie que l'utilisateur authentifié a l'un des rôles autorisés.
// id_role : 1 = Client, 2 = Administrateur, 3 = Fournisseur (cf. seed).
export function exigerRole(...rolesAutorises) {
  return (req, res, next) => {
    if (!req.utilisateur) {
      return next(new AppError('Authentification requise.', 401, 'NON_AUTHENTIFIE'));
    }
    if (!rolesAutorises.includes(Number(req.utilisateur.id_role))) {
      return next(new AppError('Accès refusé pour ce rôle.', 403, 'ACCES_REFUSE'));
    }
    next();
  };
}
