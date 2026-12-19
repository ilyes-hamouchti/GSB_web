import { appelApi } from './client.js';

// Adapte un produit renvoyé par l'API (champs SQL en snake_case) vers la forme
// attendue par les composants existants (ProductCard, Details), pour limiter
// les changements dans l'UI déjà construite.
export function adapterProduit(p) {
    return {
        id: p.id_produit,
        nom: p.nom_produit,
        categorie: p.libelle_categorie,
        idCategorie: p.id_categorie,
        description: p.description_produit,
        prixHT: Number(p.prix_ht),
        tauxTva: Number(p.taux_tva) / 100,
        image: p.image_produit && p.image_produit !== '/favicon.svg' ? p.image_produit : null,
        stock: p.quantite_stock,
        disponible: p.statut === 'Disponible' && p.quantite_stock > 0,
        fournisseur: p.raison_sociale,
        reference: p.id_produit ? `GSB-${String(p.id_produit).padStart(4, '0')}` : undefined,
        avis: p.avis,
    };
}

export async function obtenirCatalogue({ page = 1, taille = 20, recherche = '', idCategorie = '', tri = 'nom_asc' } = {}) {
    const params = new URLSearchParams();
    params.set('page', page);
    params.set('taille', taille);
    if (recherche) params.set('recherche', recherche);
    if (idCategorie) params.set('id_categorie', idCategorie);
    if (tri) params.set('tri', tri);

    const reponse = await appelApi(`/produits?${params.toString()}`);
    return {
        ...reponse,
        donnees: reponse.donnees.map(adapterProduit),
    };
}

export async function obtenirProduit(id) {
    const produit = await appelApi(`/produits/${id}`);
    return adapterProduit(produit);
}

// Catégories du thème « matériel médical » (cf. database/01_schema_initial.sql).
// Statique plutôt qu'un appel réseau supplémentaire : la liste change rarement.
export const CATEGORIES = [
    { id: '', libelle: 'Tous' },
    { id: 1, libelle: 'Matériel de diagnostic' },
    { id: 2, libelle: 'Consommables médicaux' },
    { id: 3, libelle: 'Hygiène et désinfection' },
    { id: 4, libelle: 'Équipement de cabinet' },
];
