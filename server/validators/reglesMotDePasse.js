// Règle de mot de passe partagée par tous les validateurs qui en ont
// besoin (connexion exceptée : un mot de passe existant peut avoir été
// créé avant un durcissement de la règle, donc on ne la revalide pas
// à la connexion, seulement à la création/réinitialisation).
//
// Centralisée ici après la relecture de sécurité du 19/12/2026, qui a
// trouvé deux copies légèrement différentes de cette même règle
// (auth.validators.js et comptes.validators.js) — un risque classique
// de divergence silencieuse si l'une est corrigée sans l'autre.
export const REGEX_MDP_FORT = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{12,128}$/;

export const MESSAGE_MDP_FAIBLE = 'Le mot de passe doit faire entre 12 et 128 caractères et contenir majuscule, minuscule, chiffre et caractère spécial (sans espace).';
