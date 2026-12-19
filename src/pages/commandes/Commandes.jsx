import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { RotateCcw, Trash2 } from 'lucide-react';
import './Commandes.css';
import Header from '../../components/Header.jsx';
import Footer from '../../components/Footer.jsx';
import { useCart } from '../../context/useCart.js';
import { useAuth } from '../../context/AuthContext.js';
import { obtenirCommande } from '../../api/commandes.js';

const TVA_DEMO = 0.021;
const prixFormatte = new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'EUR',
});
const dateFormattee = new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
    timeStyle: 'short',
});

function CommandesDemo() {
    const { commandesLocales, erreurCommandes, ajouterProduit, viderHistoriqueCommandes } = useCart();
    const location = useLocation();
    const navigate = useNavigate();
    const commandeId = new URLSearchParams(location.search).get('commande');
    const commandeCreee = commandesLocales.find((commande) => commande.id === commandeId);

    function recommander(commande) {
        commande.articles.forEach((article) => ajouterProduit(article, article.quantite));
        navigate('/panier');
    }

    return (
        <main className="orders-page">
            <div className="orders-page__heading">
                <div>
                    <h1>Mes commandes</h1>
                    <p>Historique de vos commandes de démonstration sur ce navigateur.</p>
                </div>
                {commandesLocales.length > 0 && (
                    <button className="orders-page__clear" type="button" onClick={viderHistoriqueCommandes}>
                        <Trash2 size={16} aria-hidden="true" />
                        Effacer l’historique
                    </button>
                )}
            </div>

            <p className="orders-page__notice">
                Les commandes sont enregistrées localement pour cette démonstration (visiteur non connecté).
                <Link to="/login" state={{ depuis: '/commandes' }}> Connectez-vous</Link> pour un historique réel et persistant.
            </p>

            {erreurCommandes && <p className="orders-page__storage-error" role="status">{erreurCommandes}</p>}

            {commandeCreee && (
                <p className="orders-page__confirmation" role="status">
                    La commande {commandeCreee.id} a été ajoutée à l’historique de démonstration.
                </p>
            )}

            {commandesLocales.length === 0 ? (
                <section className="orders-page__empty">
                    <h2>Aucune commande pour le moment</h2>
                    <p>Ajoutez des produits au panier pour créer une commande de démonstration.</p>
                    <Link to="/">Parcourir le catalogue</Link>
                </section>
            ) : (
                <div className="orders-list">
                    {commandesLocales.map((commande) => {
                        const totalHT = commande.articles.reduce(
                            (total, article) => total + article.prixHT * article.quantite,
                            0,
                        );
                        return (
                            <article className="order-card" key={commande.id}>
                                <div className="order-card__header">
                                    <div>
                                        <h2>{commande.id}</h2>
                                        <p>
                                            {dateFormattee.format(new Date(commande.date))}
                                            <span className="order-card__badge">Démo</span>
                                        </p>
                                    </div>
                                    <strong>{prixFormatte.format(totalHT * (1 + TVA_DEMO))} TTC</strong>
                                </div>
                                <ul className="order-card__items">
                                    {commande.articles.map((article) => (
                                        <li key={article.id}>
                                            <Link to={`/details/${article.id}`}>{article.nom}</Link>
                                            <span>Qté : {article.quantite}</span>
                                            <strong>{prixFormatte.format(article.prixHT * article.quantite)} HT</strong>
                                        </li>
                                    ))}
                                </ul>
                                <div className="order-card__footer">
                                    <span>Total HT : {prixFormatte.format(totalHT)}</span>
                                    <button className="order-card__reorder" type="button" onClick={() => recommander(commande)}>
                                        <RotateCcw size={16} aria-hidden="true" />
                                        Ajouter à nouveau au panier
                                    </button>
                                </div>
                            </article>
                        );
                    })}
                </div>
            )}
        </main>
    );
}

function CommandesReelles() {
    const { commandesServeur, rafraichirCommandesServeur, ajouterProduit } = useCart();
    const [chargement, setChargement] = useState(true);
    const [erreur, setErreur] = useState('');
    const [detailOuvert, setDetailOuvert] = useState(null);
    const [detail, setDetail] = useState(null);
    const location = useLocation();
    const navigate = useNavigate();
    const commandeIdConfirmee = new URLSearchParams(location.search).get('commande');

    useEffect(() => {
        rafraichirCommandesServeur()
            .catch((err) => setErreur(err.message || 'Impossible de charger vos commandes.'))
            .finally(() => setChargement(false));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    async function voirDetail(id) {
        if (detailOuvert === id) {
            setDetailOuvert(null);
            setDetail(null);
            return;
        }
        setDetailOuvert(id);
        try {
            const donnees = await obtenirCommande(id);
            setDetail(donnees);
        } catch {
            setDetail(null);
        }
    }

    function recommander() {
        if (!detail) return;
        detail.lignes.forEach((ligne) => ajouterProduit({
            id: ligne.id_produit,
            nom: ligne.nom_produit,
            prixHT: Number(ligne.prix_ht_unitaire_fige),
            tauxTva: Number(ligne.taux_tva_applique_fige) / 100,
        }, ligne.quantite));
        navigate('/panier');
    }

    if (chargement) return <main className="orders-page"><p>Chargement de vos commandes…</p></main>;

    return (
        <main className="orders-page">
            <div className="orders-page__heading">
                <div>
                    <h1>Mes commandes</h1>
                    <p>Historique réel de vos commandes, enregistré sur le serveur.</p>
                </div>
            </div>

            {erreur && <p className="orders-page__storage-error" role="alert">{erreur}</p>}
            {commandeIdConfirmee && (
                <p className="orders-page__confirmation" role="status">
                    Commande #{commandeIdConfirmee} enregistrée avec succès.
                </p>
            )}

            {commandesServeur.length === 0 ? (
                <section className="orders-page__empty">
                    <h2>Aucune commande pour le moment</h2>
                    <p>Ajoutez des produits au panier pour passer votre première commande.</p>
                    <Link to="/">Parcourir le catalogue</Link>
                </section>
            ) : (
                <div className="orders-list">
                    {commandesServeur.map((commande) => (
                        <article className="order-card" key={commande.id_commande}>
                            <div className="order-card__header">
                                <div>
                                    <h2>{commande.numero_commande}</h2>
                                    <p>
                                        {dateFormattee.format(new Date(commande.date_commande))}
                                        <span className="order-card__badge">{commande.libelle_statut}</span>
                                    </p>
                                </div>
                                <strong>{prixFormatte.format(Number(commande.total_ttc))} TTC</strong>
                            </div>

                            <div className="order-card__footer">
                                <span>{commande.nombre_articles} article(s)</span>
                                <button className="order-card__reorder" type="button" onClick={() => voirDetail(commande.id_commande)}>
                                    {detailOuvert === commande.id_commande ? 'Masquer le détail' : 'Voir le détail'}
                                </button>
                            </div>

                            {detailOuvert === commande.id_commande && detail && (
                                <>
                                    <ul className="order-card__items">
                                        {detail.lignes.map((ligne) => (
                                            <li key={ligne.id_produit}>
                                                <Link to={`/details/${ligne.id_produit}`}>{ligne.nom_produit}</Link>
                                                <span>Qté : {ligne.quantite}</span>
                                                <strong>{prixFormatte.format(ligne.prix_ht_unitaire_fige * ligne.quantite)} HT</strong>
                                            </li>
                                        ))}
                                    </ul>
                                    <div className="order-card__footer">
                                        <span>Livraison : {detail.livraison_adresse ? `${detail.livraison_adresse}, ${detail.livraison_code_postal} ${detail.livraison_ville}` : 'Non renseignée'}</span>
                                        <button className="order-card__reorder" type="button" onClick={recommander}>
                                            <RotateCcw size={16} aria-hidden="true" />
                                            Commander à nouveau
                                        </button>
                                    </div>
                                </>
                            )}
                        </article>
                    ))}
                </div>
            )}
        </main>
    );
}

function Commandes() {
    const { estConnecte } = useAuth();
    return (
        <>
            <Header />
            {estConnecte ? <CommandesReelles /> : <CommandesDemo />}
            <Footer />
        </>
    );
}

export default Commandes;
