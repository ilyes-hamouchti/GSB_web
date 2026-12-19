import { appelApi } from './client.js';

export async function obtenirProfil() {
    return appelApi('/auth/moi');
}

export async function modifierProfil({ nom, prenom }) {
    return appelApi('/auth/moi', { method: 'PATCH', body: { nom, prenom } });
}

export async function exporterMesDonnees() {
    return appelApi('/rgpd/export');
}

export async function supprimerMonCompte() {
    return appelApi('/rgpd/compte', { method: 'DELETE' });
}
