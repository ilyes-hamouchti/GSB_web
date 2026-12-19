// Évite de répéter try/catch dans chaque contrôleur : toute erreur
// (y compris une rejection de promesse) est transmise à `next`, donc
// au middleware d'erreurs centralisé.
export default function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}
