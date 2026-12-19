import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import './Catalogue.css';
import ProductCard from '../../components/ProductCard.jsx';
import Header from '../../components/Header.jsx';
import Footer from '../../components/Footer.jsx';
import { useCart } from '../../context/useCart.js';
import { obtenirCatalogue, CATEGORIES } from '../../api/produits.js';

const TAILLE_PAGE = 6;

function Catalogue() {
    const [idCategorie, setIdCategorie] = useState('');
    const [recherche, setRecherche] = useState('');
    const [rechercheDiffere, setRechercheDiffere] = useState('');
    const [tri, setTri] = useState('nom_asc');
    const [page, setPage] = useState(1);

    const [produits, setProduits] = useState([]);
    const [total, setTotal] = useState(0);
    const [chargement, setChargement] = useState(true);
    const [erreur, setErreur] = useState('');

    const { ajouterProduit } = useCart();

    // Attend une petite pause après la frappe avant d'interroger l'API,
    // pour ne pas lancer une requête à chaque caractère tapé.
    useEffect(() => {
        const minuteur = setTimeout(() => setRechercheDiffere(recherche), 300);
        return () => clearTimeout(minuteur);
    }, [recherche]);

    useEffect(() => {
        let annule = false;
        setChargement(true);
        setErreur('');

        obtenirCatalogue({ page, taille: TAILLE_PAGE, recherche: rechercheDiffere, idCategorie, tri })
            .then((reponse) => {
                if (annule) return;
                setProduits(reponse.donnees);
                setTotal(reponse.total);
            })
            .catch((err) => {
                if (annule) return;
                setErreur(err.message || 'Impossible de charger le catalogue pour le moment.');
                setProduits([]);
                setTotal(0);
            })
            .finally(() => {
                if (!annule) setChargement(false);
            });

        return () => { annule = true; };
    }, [page, rechercheDiffere, idCategorie, tri]);

    function changerCategorie(valeur) {
        setIdCategorie(valeur);
        setPage(1);
    }

    function changerRecherche(event) {
        setRecherche(event.target.value);
        setPage(1);
    }

    function changerTri(event) {
        setTri(event.target.value);
        setPage(1);
    }

    function reinitialiserFiltres() {
        setIdCategorie('');
        setRecherche('');
        setTri('nom_asc');
        setPage(1);
    }

    const totalPages = Math.max(1, Math.ceil(total / TAILLE_PAGE));

    return (
      <>
        <Header />
        <section className="catalogue-page">
            <div className="catalogue-page__top">
                <div>
                    <h1 className="catalogue-page__title">Catalogue de matériel médical</h1>
                    <p className="catalogue-page__subtitle">GSB Galaxy Swiss Bourdin — catalogue professionnel</p>
                </div>

                <div className="catalogue-page__search">
                    <Search size={14} color="#9aa5b4" />
                    <input
                        type="search"
                        placeholder="Rechercher un produit..."
                        value={recherche}
                        onChange={changerRecherche}
                    />
                </div>
            </div>

            <div className="catalogue-page__filters">
                <div className="catalogue-page__chips">
                    {CATEGORIES.map((cat) => (
                        <button
                            key={cat.libelle}
                            type="button"
                            className={`chip ${idCategorie === cat.id ? 'chip--active' : ''}`}
                            onClick={() => changerCategorie(cat.id)}
                        >
                            {cat.libelle}
                        </button>
                    ))}
                </div>

                <div className="catalogue-page__options">
                    <label className="catalogue-page__option">
                        Trier :
                        <select value={tri} onChange={changerTri}>
                            <option value="nom_asc">Nom (A → Z)</option>
                            <option value="nom_desc">Nom (Z → A)</option>
                            <option value="prix_asc">Prix croissant</option>
                            <option value="prix_desc">Prix décroissant</option>
                        </select>
                    </label>

                    <button type="button" className="catalogue-page__reset" onClick={reinitialiserFiltres}>
                        Réinitialiser
                    </button>
                </div>
            </div>

            {chargement && <p className="products-page__empty">Chargement du catalogue…</p>}
            {!chargement && erreur && <p className="products-page__empty" role="alert">{erreur}</p>}

            {!chargement && !erreur && (
                <>
                    <div className="catalogue-page__list">
                        {produits.map((p) => (
                            <ProductCard
                                key={p.id}
                                produit={p}
                                onAjouter={() => ajouterProduit(p)}
                            />
                        ))}
                    </div>

                    {total === 0 && <p className="products-page__empty">Aucun produit ne correspond aux critères.</p>}

                    {totalPages > 1 && (
                        <div className="pagination">
                            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                                ← Précédente
                            </button>

                            <span>Page {page} / {totalPages}</span>

                            <button type="button" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                                Suivante →
                            </button>
                        </div>
                    )}
                </>
            )}
        </section>

        <Footer />
      </>
    );
}

export default Catalogue;
