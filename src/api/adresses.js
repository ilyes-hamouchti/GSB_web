import { appelApi } from './client.js';

export async function listerMesAdresses() {
    return appelApi('/adresses');
}

export async function creerAdresse(adresse) {
    return appelApi('/adresses', { method: 'POST', body: adresse });
}

export async function definirAdresseParDefaut(id) {
    return appelApi(`/adresses/${id}/defaut`, { method: 'PATCH' });
}

export async function supprimerAdresse(id) {
    return appelApi(`/adresses/${id}`, { method: 'DELETE' });
}
