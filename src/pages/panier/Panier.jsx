import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Minus, Plus, Trash2 } from 'lucide-react';
import './Panier.css';
import Header from '../../components/Header.jsx';
import Footer from '../../components/Footer.jsx';
import { useCart } from '../../context/useCart.js';
import { useAuth } from '../../context/AuthContext.js';
import { listerMesAdresses } from '../../api/adresses.js';

const prixFormatte = new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
});

function Panier() {
    const {
        items, modifierQuantite, supprimerProduit, viderPanier,
        passerCommande, passerCommandeLocale, erreurPanier, chargementPanier,
    } = useCart();
    const { estConnecte } = useAuth();
    const navigate = useNavigate();

    const [adresses, setAdresses] = useState([]);
    const [idAdresse, setIdAdresse] = useState('');
    const [codePromo, setCodePromo] = useState('');
    const [messageCommande, setMessageCommande] = useState('');
    const [enCours, setEnCours] = useState(false);

    useEffect(() => {
        if (!estConnecte) return;
        listerMesAdresses()
            .then((liste) => {
                setAdresses(liste);
                const parDefaut = liste.find((a) => a.est_defaut) ?? liste[0];
                if (parDefaut) setIdAdresse(String(parDefaut.id_adresse));
            })
            .catch(() => setAdresses([]));
    }, [estConnecte]);

    // Prix HT/TTC calculés avec le taux de TVA réel de chaque produit
    // (les anciens prix fixes à 2,1 % ne s'appliquaient qu'aux médicaments
    // remboursables ; le thème matériel médical a des taux variables, cf. seeds).
    const totalHT = items.reduce((total, item) => total + item.prixHT * item.quantite, 0);
    const totalTTC = items.reduce((total, item) => total + item.prixHT * item.quantite * (1 + (item.tauxTva ?? 0.20)), 0);

    async function confirmerCommande() {
        setMessageCommande('');

        if (!estConnecte) {
            // Parcours « démonstration » pour un visiteur non connecté : la commande
            // reste locale à ce navigateur (voir CartProvider.passerCommandeLocale).
            const commande = passerCommandeLocale();
            if (commande) navigate(`/commandes?commande=${encodeURIComponent(commande.id)}`);
            return;
        }

        setEnCours(true);
        const { commande, erreur } = await passerCommande({ idAdresse: idAdresse || undefined, codePromo: codePromo || undefined });
        setEnCours(false);

        if (erreur) {
            setMessageCommande(erreur);
            return;
        }
        if (commande) {
            navigate(`/commandes?commande=${encodeURIComponent(commande.id_commande)}`);
        }
    }

    return (
        <>
            <Header />
            <main className="cart-page">
                <div className="cart-page__heading">
                    <div>
                        <h1>Mon panier</h1>
                        <p>{estConnecte ? 'Panier enregistré sur votre compte.' : 'Panier de démonstration (non connecté).'}</p>
                    </div>
                    {items.length > 0 && (
                        <button className="cart-page__clear" type="button" onClick={viderPanier}>
                            Vider le panier
                        </button>
                    )}
                </div>

                {!estConnecte && (
                    <p className="cart-summary__notice">
                        <Link to="/login" state={{ depuis: '/panier' }}>Connectez-vous</Link> pour enregistrer votre panier
                        et passer une commande réelle. Sans connexion, la commande reste une démonstration locale.
                    </p>
                )}
                {erreurPanier && <p className="orders-page__storage-error" role="alert">{erreurPanier}</p>}
                {chargementPanier && <p>Synchronisation du panier…</p>}

                {items.length === 0 ? (
                    <section className="cart-page__empty">
                        <p>Votre panier est vide.</p>
                        <Link to="/">Découvrir le catalogue</Link>
                    </section>
                ) : (
                    <>
                        <div className="cart-page__items">
                            {items.map((item) => (
                                <article className="cart-item" key={item.id}>
                                    <div className="cart-item__description">
                                        <Link to={`/details/${item.id}`}>{item.nom}</Link>
                                        {item.categorie && <span>{item.categorie}</span>}
                                        <span>{prixFormatte.format(item.prixHT)} HT / unité</span>
                                    </div>
                                    <div className="cart-item__actions">
                                        <div className="cart-item__quantity" aria-label={`Quantité de ${item.nom}`}>
                                            <button
                                                type="button"
                                                aria-label={`Retirer une unité de ${item.nom}`}
                                                onClick={() => modifierQuantite(item.id, item.quantite - 1)}
                                            >
                                                <Minus size={14} />
                                            </button>
                                            <span aria-live="polite">{item.quantite}</span>
                                            <button
                                                type="button"
                                                aria-label={`Ajouter une unité de ${item.nom}`}
                                                onClick={() => modifierQuantite(item.id, item.quantite + 1)}
                                            >
                                                <Plus size={14} />
                                            </button>
                                        </div>
                                        <strong>{prixFormatte.format(item.prixHT * item.quantite)} HT</strong>
                                        <button
                                            className="cart-item__remove"
                                            type="button"
                                            aria-label={`Supprimer ${item.nom} du panier`}
                                            onClick={() => supprimerProduit(item.id)}
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>

                        <section className="cart-summary" aria-label="Totaux du panier">
                            <p><span>Total HT</span><strong>{prixFormatte.format(totalHT)}</strong></p>
                            <p><span>TVA</span><strong>{prixFormatte.format(totalTTC - totalHT)}</strong></p>
                            <p className="cart-summary__total"><span>Total TTC</span><strong>{prixFormatte.format(totalTTC)}</strong></p>

                            {estConnecte && (
                                <>
                                    {adresses.length > 0 ? (
                                        <label className="catalogue-page__option" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.3rem' }}>
                                            Adresse de livraison
                                            <select value={idAdresse} onChange={(e) => setIdAdresse(e.target.value)}>
                                                {adresses.map((a) => (
                                                    <option key={a.id_adresse} value={a.id_adresse}>
                                                        {a.libelle ? `${a.libelle} — ` : ''}{a.adresse_ligne}, {a.ville}
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                    ) : (
                                        <p className="cart-summary__notice">
                                            Aucune adresse enregistrée. <Link to="/compte">Ajoutez-en une</Link> (facultatif).
                                        </p>
                                    )}

                                    <label className="catalogue-page__option" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.3rem' }}>
                                        Code promo (facultatif)
                                        <input
                                            type="text"
                                            value={codePromo}
                                            onChange={(e) => setCodePromo(e.target.value)}
                                            placeholder="Ex. BIENVENUE10"
                                        />
                                    </label>
                                </>
                            )}

                            {!estConnecte && (
                                <p className="cart-summary__notice">
                                    Démonstration : aucune commande réelle ne sera envoyée.
                                </p>
                            )}
                            {messageCommande && <p className="orders-page__storage-error" role="alert">{messageCommande}</p>}

                            <button
                                className="cart-summary__submit"
                                type="button"
                                onClick={confirmerCommande}
                                disabled={enCours}
                            >
                                {estConnecte ? (enCours ? 'Envoi en cours…' : 'Confirmer la commande') : 'Confirmer la commande (démo)'}
                            </button>
                        </section>
                    </>
                )}
            </main>
            <Footer />
        </>
    );
}

export default Panier;
