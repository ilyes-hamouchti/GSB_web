import jwt from 'jsonwebtoken';

// L'algorithme est fixé explicitement à la signature ET à la
// vérification (plutôt que de laisser jsonwebtoken le déduire du
// token reçu). C'est une recommandation standard (OWASP JWT Cheat
// Sheet) contre les attaques de confusion d'algorithme : un token
// forgé avec `alg` différent de celui attendu est rejeté d'emblée,
// avant même la vérification de la signature.
const ALGORITHME = 'HS256';

export function genererAccessToken(utilisateur) {
  return jwt.sign(
    { sub: utilisateur.id_utilisateur, role: utilisateur.id_role },
    process.env.JWT_ACCESS_SECRET,
    { algorithm: ALGORITHME, expiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m' },
  );
}

export function genererRefreshToken(utilisateur) {
  return jwt.sign(
    { sub: utilisateur.id_utilisateur, type: 'refresh' },
    process.env.JWT_REFRESH_SECRET,
    { algorithm: ALGORITHME, expiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d' },
  );
}

export function verifierAccessToken(token) {
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET, { algorithms: [ALGORITHME] });
}

export function verifierRefreshToken(token) {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET, { algorithms: [ALGORITHME] });
}
