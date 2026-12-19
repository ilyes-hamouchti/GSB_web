import jwt from 'jsonwebtoken';

export function genererAccessToken(utilisateur) {
  return jwt.sign(
    { sub: utilisateur.id_utilisateur, role: utilisateur.id_role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '15m' },
  );
}

export function genererRefreshToken(utilisateur) {
  return jwt.sign(
    { sub: utilisateur.id_utilisateur, type: 'refresh' },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d' },
  );
}

export function verifierAccessToken(token) {
  return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
}

export function verifierRefreshToken(token) {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
}
