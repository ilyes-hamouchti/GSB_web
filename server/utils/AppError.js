// Erreur métier "attendue" (ex. identifiants invalides, stock
// insuffisant) : le middleware d'erreurs centralisé sait qu'elle peut
// être montrée telle quelle au client, contrairement à une exception
// technique imprévue dont seul un message générique doit sortir.
export default class AppError extends Error {
  constructor(message, statusCode = 400, code = 'ERREUR') {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.estOperationnelle = true;
  }
}
