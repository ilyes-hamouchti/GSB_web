import { useEffect, useRef, useState } from 'react';
import { CartContext } from './CartContext.js';
import { useAuth } from './AuthContext.js';
import { obtenirPanierServeur, definirLignePanier, viderPanierServeur } from '../api/panier.js';
import { creerCommande as creerCommandeApi, listerMesCommandes } from '../api/commandes.js';

const COMMANDES_STORAGE_KEY = 'gsb-commandes';

function lireCommandesLocales() {
    try {
        const donnees = window.localStorage.getItem(COMMANDES_STORAGE_KEY);
        if (!donnees) return { commandes: [], erreur: '' };

        const commandes = JSON.parse(donnees);
        if (!Array.isArray(commandes) || !commandes.every((commande) => (
            commande
            && typeof commande.id === 'string'
            && !Number.isNaN(Date.parse(commande.date))
            && Array.isArray(commande.articles)
            && commande.articles.length > 0
            && commande.articles.every((article) => (
                article
                && (typeof article.id === 'number' || typeof article.id === 'string')
                && typeof article.nom === 'string'
                && Number.isFinite(article.prixHT)
                && article.prixHT >= 0
                && Number.isInteger(article.quantite)
                && article.quantite > 0
            ))
        ))) {
            throw new Error('Le format de l’historique de commandes est invalide.');
        }

        return { commandes, erreur: '' };
    } catch (error) {
        console.error('Impossible de lire l’historique des commandes.', error);
        return {
            commandes: [],
            erreur: 'L’historique local des commandes est indisponible sur ce navigateur.',
        };
    }
}

function enregistrerCommandesLocales(commandes) {
    try {
        window.localStorage.setItem(COMMANDES_STORAGE_KEY, JSON.stringify(commandes));
        return '';
    } catch (error) {
        console.error('Impossible d’enregistrer l’historique des commandes.', error);
        return 'La commande est visible pendant cette session, mais n’a pas pu être enregistrée dans ce navigateur.';
    }
}

// Transforme une ligne de panier renvoyée par l'API serveur vers la forme
// utilisée dans l'UI (ProductCard, Panier...), identique à l'adaptateur du catalogue.
function adapterLigneServeur(ligne) {
    return {
        id: ligne.id_produit,
        nom: ligne.nom_produit,
        prixHT: Number(ligne.prix_ht),
        tauxTva: Number(ligne.taux_tva) / 100,
        image: ligne.image_produit && ligne.image_produit !== '/favicon.svg' ? ligne.image_produit : null,
        stock: ligne.quantite_stock,
        quantite: ligne.quantite,
    };
}

export function CartProvider({ children }) {
    const { estConnecte } = useAuth();
    const [items, setItems] = useState([]);
    const [chargementPanier, setChargementPanier] = useState(false);
    const [erreurPanier, setErreurPanier] = useState('');

    const [historiqueLocal, setHistoriqueLocal] = useState(lireCommandesLocales);
    const [commandesServeur, setCommandesServeur] = useState([]);
    const { commandes: commandesLocales, erreur: erreurCommandes } = historiqueLocal;

    // Garde le panier local « invité » en mémoire pendant la transition,
    // pour pouvoir le transférer au serveur juste après la connexion.
    const panierInviteAuMomentDeLaConnexion = useRef(null);

    async function rafraichirPanierServeur() {
        const reponse = await obtenirPanierServeur();
        setItems(reponse.lignes.map(adapterLigneServeur));
    }

    // Quand l'utilisateur se connecte : on récupère son panier serveur, et si
    // son panier invité (local) contenait des articles non encore enregistrés
    // côté serveur, on les y ajoute avant de synchroniser l'affichage.
    useEffect(() => {
        if (!estConnecte) return;

        let annule = false;
        (async () => {
            setChargementPanier(true);
            setErreurPanier('');
            try {
                const panierInvite = panierInviteAuMomentDeLaConnexion.current ?? items;
                panierInviteAuMomentDeLaConnexion.current = null;

                const reponse = await obtenirPanierServeur();
                const lignesServeur = reponse.lignes.map(adapterLigneServeur);

                if (lignesServeur.length === 0 && panierInvite.length > 0) {
                    for (const item of panierInvite) {
                        await definirLignePanier(item.id, item.quantite);
                    }
                    const reponseApresFusion = await obtenirPanierServeur();
                    if (!annule) setItems(reponseApresFusion.lignes.map(adapterLigneServeur));
                } else if (!annule) {
                    setItems(lignesServeur);
                }
            } catch (erreur) {
                if (!annule) setErreurPanier(erreur.message || 'Impossible de charger votre panier.');
            } finally {
                if (!annule) setChargementPanier(false);
            }
        })();

        return () => { annule = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [estConnecte]);

    async function ajouterProduit(produit, quantite = 1) {
        if (estConnecte) {
            const ligneExistante = items.find((item) => item.id === produit.id);
            const nouvelleQuantite = (ligneExistante?.quantite ?? 0) + quantite;
            setErreurPanier('');
            try {
                await definirLignePanier(produit.id, nouvelleQuantite);
                await rafraichirPanierServeur();
            } catch (erreur) {
                setErreurPanier(erreur.message || "Impossible d'ajouter ce produit au panier.");
            }
            return;
        }

        setItems((currentItems) => {
            const existingItem = currentItems.find((item) => item.id === produit.id);
            if (existingItem) {
                return currentItems.map((item) => (
                    item.id === produit.id
                        ? { ...item, quantite: item.quantite + quantite }
                        : item
                ));
            }
            return [...currentItems, { ...produit, quantite }];
        });
    }

    async function modifierQuantite(id, quantite) {
        if (estConnecte) {
            setErreurPanier('');
            try {
                await definirLignePanier(id, quantite);
                await rafraichirPanierServeur();
            } catch (erreur) {
                setErreurPanier(erreur.message || 'Impossible de modifier la quantité.');
            }
            return;
        }

        setItems((currentItems) => currentItems
            .map((item) => (item.id === id ? { ...item, quantite } : item))
            .filter((item) => item.quantite > 0));
    }

    async function supprimerProduit(id) {
        await modifierQuantite(id, 0);
    }

    async function viderPanier() {
        if (estConnecte) {
            setErreurPanier('');
            try {
                await viderPanierServeur();
                setItems([]);
            } catch (erreur) {
                setErreurPanier(erreur.message || 'Impossible de vider le panier.');
            }
            return;
        }
        setItems([]);
    }

    // Pour un visiteur non connecté : commande de démonstration, purement locale.
    // Pour un compte connecté : vraie commande transactionnelle côté serveur
    // (déclenche les triggers de stock ; voir server/controllers/commandes.controller.js).
    async function passerCommande({ idAdresse, codePromo } = {}) {
        if (items.length === 0) return { erreur: null, commande: null, exigeConnexion: false };

        if (!estConnecte) {
            return { erreur: null, commande: null, exigeConnexion: true };
        }

        try {
            const resultat = await creerCommandeApi({ idAdresse, codePromo });
            setItems([]);
            await rafraichirCommandesServeur();
            return { erreur: null, commande: resultat, exigeConnexion: false };
        } catch (erreur) {
            return { erreur: erreur.message || 'La commande n’a pas pu être créée.', commande: null, exigeConnexion: false };
        }
    }

    async function rafraichirCommandesServeur() {
        const commandes = await listerMesCommandes();
        setCommandesServeur(commandes);
        return commandes;
    }

    // Historique « démo » local, conservé pour les visiteurs non connectés.
    function passerCommandeLocale() {
        if (items.length === 0) return null;
        const commande = {
            id: `GSB-${Date.now()}`,
            date: new Date().toISOString(),
            articles: items.map((item) => ({ ...item })),
        };
        const nouvellesCommandes = [commande, ...commandesLocales];
        const erreur = enregistrerCommandesLocales(nouvellesCommandes);
        setHistoriqueLocal({ commandes: nouvellesCommandes, erreur });
        setItems([]);
        return commande;
    }

    function viderHistoriqueCommandes() {
        const erreur = enregistrerCommandesLocales([]);
        setHistoriqueLocal({ commandes: [], erreur });
    }

    return (
        <CartContext.Provider value={{
            items,
            chargementPanier,
            erreurPanier,
            commandesLocales,
            erreurCommandes,
            commandesServeur,
            rafraichirCommandesServeur,
            nombreArticles: items.reduce((total, item) => total + item.quantite, 0),
            ajouterProduit,
            modifierQuantite,
            supprimerProduit,
            viderPanier,
            passerCommande,
            passerCommandeLocale,
            viderHistoriqueCommandes,
        }}>
            {children}
        </CartContext.Provider>
    );
}
