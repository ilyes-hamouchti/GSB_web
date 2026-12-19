import { Pill } from 'lucide-react';
import { Link } from 'react-router';
import './ProductCard.css';

function ProductCard({ produit, onAjouter }) {
    const { id, nom, categorie, description, prixHT, image, tauxTva, disponible } = produit;
    const prixTTC = prixHT * (1 + (tauxTva ?? 0.20));
    const rupture = disponible === false;

    return (
        <article className="product-card">
            <div className="product-card__media">
                <span className="product-card__badge">{categorie}</span>
                {image ? (
                    <img src={image} alt={nom} />
                ) : (
                    <Pill size={36} color="#13a69f" />
                )}
            </div>

            <div className="product-card__content">
                <h2 className="product-card__title">{nom}</h2>
                <p className="product-card__description">{description}</p>

                <p className="product-card__price">
                    <span className="product-card__ht">{prixHT.toFixed(2).replace('.', ',')} € HT</span>
                    <strong>{prixTTC.toFixed(2).replace('.', ',')} €</strong>
                    <span className="product-card__ttc">TTC</span>
                </p>

                {rupture && <p className="product-card__rupture">Rupture de stock</p>}

                <div className="product-card__actions">
                    <button type="button" className="product-card__add" onClick={onAjouter} disabled={rupture}>
                        Ajouter au panier
                    </button>
                    <Link className="product-card__details" to={`/details/${id}`}>
                        Détails
                    </Link>
                </div>
            </div>
        </article>
    );
}

export default ProductCard;