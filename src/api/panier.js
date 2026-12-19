import { appelApi } from './client.js';

export async function obtenirPanierServeur() {
    return appelApi('/panier');
}

export async function definirLignePanier(idProduit, quantite) {
    return appelApi(`/panier/${idProduit}`, { method: 'PUT', body: { quantite } });
}

export async function viderPanierServeur() {
    return appelApi('/panier', { method: 'DELETE' });
}
