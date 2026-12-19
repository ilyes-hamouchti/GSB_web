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
