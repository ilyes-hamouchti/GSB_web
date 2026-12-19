import { appelApi } from './client.js';

export async function creerCommande({ idAdresse, codePromo } = {}) {
    return appelApi('/commandes', {
        method: 'POST',
        body: {
            ...(idAdresse ? { id_adresse: idAdresse } : {}),
            ...(codePromo ? { code_promo: codePromo } : {}),
        },
    });
}

export async function listerMesCommandes() {
    return appelApi('/commandes');
}

export async function obtenirCommande(id) {
    return appelApi(`/commandes/${id}`);
}
