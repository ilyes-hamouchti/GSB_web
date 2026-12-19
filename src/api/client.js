// Client HTTP minimal pour parler à l'API GSB (server/).
// - Envoie le cookie httpOnly de refresh automatiquement (credentials: 'include').
// - Rafraîchit le token d'accès une fois en cas de 401, puis rejoue la requête.
// - Le token d'accès est gardé en mémoire (pas de localStorage) pour limiter le risque de vol via XSS.

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

let accessToken = null;
let onAuthChange = null;

export function definirToken(token) {
    accessToken = token;
}

export function obtenirToken() {
    return accessToken;
}

// Permet au contexte d'authentification de réagir si le token devient invalide (session expirée).
export function surChangementAuth(callback) {
    onAuthChange = callback;
}

async function rafraichirToken() {
    try {
        const reponse = await fetch(`${BASE_URL}/auth/rafraichir`, {
            method: 'POST',
            credentials: 'include',
        });
        if (!reponse.ok) return null;
        const donnees = await reponse.json();
        accessToken = donnees.accessToken;
        return accessToken;
    } catch {
        return null;
    }
}

export async function appelApi(chemin, options = {}) {
    const { body, ...reste } = options;
    const entetes = {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...(options.entetes || {}),
    };

    const executer = () => fetch(`${BASE_URL}${chemin}`, {
        ...reste,
        credentials: 'include',
        headers: entetes,
        body: body ? JSON.stringify(body) : undefined,
    });

    let reponse = await executer();

    // Token d'accès expiré : on tente un seul rafraîchissement silencieux.
    if (reponse.status === 401 && accessToken) {
        const nouveauToken = await rafraichirToken();
        if (nouveauToken) {
            entetes.Authorization = `Bearer ${nouveauToken}`;
            reponse = await fetch(`${BASE_URL}${chemin}`, {
                ...reste,
                credentials: 'include',
                headers: entetes,
                body: body ? JSON.stringify(body) : undefined,
            });
        } else if (onAuthChange) {
            onAuthChange(null);
        }
    }

    if (reponse.status === 204) return null;

    let donnees = null;
    try {
        donnees = await reponse.json();
    } catch {
        donnees = null;
    }

    if (!reponse.ok) {
        const erreur = new Error(donnees?.erreur || `Erreur ${reponse.status}`);
        erreur.code = donnees?.code;
        erreur.statut = reponse.status;
        erreur.details = donnees?.details;
        throw erreur;
    }

    return donnees;
}

export { rafraichirToken };
