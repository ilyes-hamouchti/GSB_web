import { Link, useNavigate } from 'react-router';
import './Header.css';
import Logo from '../assets/logo-GSB.png';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '../context/useCart.js';
import { useAuth } from '../context/AuthContext.js';

function Header() {
    const { nombreArticles } = useCart();
    const { estConnecte, utilisateur, deconnecter } = useAuth();
    const navigate = useNavigate();

    async function handleDeconnexion() {
        await deconnecter();
        navigate('/');
    }

    return (
        <header className="site-header">
            <Link className="site-header__logo" to="/" aria-label="GSB, accueil">
                <img src={Logo} alt="" />
                <h3>GSB</h3>
            </Link>

            <nav className="site-header__nav">
                <Link className="site-header__link" to="/">
                    Catalogue
                </Link>
                <Link className="site-header__link" to="/commandes">
                    Mes commandes
                </Link>
                <Link className="site-header__link" to="/compte">
                    Mon compte
                </Link>
                {estConnecte ? (
                    <button type="button" className="site-header__link site-header__link--button" onClick={handleDeconnexion}>
                        Déconnexion ({utilisateur.prenom})
                    </button>
                ) : (
                    <Link className="site-header__link" to="/login">
                        Connexion
                    </Link>
                )}
            </nav>

            <div className="site-header__panier">
                <Link to="/panier" className="site-header__cart-link">
                    <ShoppingCart aria-hidden="true" />
                    <span>Mon panier</span>
                    <span className="site-header__cart-count" aria-label={`${nombreArticles} article${nombreArticles > 1 ? 's' : ''}`}>
                        {nombreArticles}
                    </span>
                </Link>
            </div>
        </header>
    );
}

export default Header;