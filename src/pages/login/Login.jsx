import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router';
import './Login.css'
import Logo from '../../assets/logo-GSB.png';
import { ClipboardList, ShieldCheck, Package, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.js';

function Login() {

    const [message, setMessage] = useState('');
    const [enCours, setEnCours] = useState(false);
    const { connecter } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogin = async (e) => {
        e.preventDefault();
        setMessage('');
        setEnCours(true);

        const formulaire = new FormData(e.target);
        const email = formulaire.get('email');
        const motDePasse = formulaire.get('password');

        try {
            await connecter(email, motDePasse);
            const destination = location.state?.depuis || '/';
            navigate(destination, { replace: true });
        } catch (erreur) {
            // Message volontairement générique (voir AUTH-04) : ne jamais indiquer
            // si c'est l'email ou le mot de passe qui est erroné, ni si le compte existe.
            setMessage(erreur.statut === 429
                ? 'Trop de tentatives. Réessayez dans quelques minutes.'
                : (erreur.message || 'Connexion impossible. Vérifiez vos identifiants.'));
        } finally {
            setEnCours(false);
        }
    };

    return (
        <>
            <section className="login__wrapper">
                <div className="login__wrapper-gauche">
                    <div className="login__wrapper-logo">
                        <img src={Logo} alt="" />
                        <h3>GSB</h3>
                    </div>
                    <h1>L’e-boutique des professionnels de santé.</h1>
                    <p>Consultez le catalogue du laboratoire Galaxy Swiss Bourdin et passez commande en ligne, en toute sécurité.</p>

                    <ul>
                        <li><Package color="#13a69f" />Catalogue complet, à jour en temps réel</li>
                        <li><ClipboardList color="#13a69f" />Commande et historique centralisés</li>
                        <li><ShieldCheck color="#13a69f" />Accès réservé et données protégées</li>
                    </ul>
                    
                    <p>Galaxy Swiss Bourdin — Siège : Paris. Accès réservé aux comptes habilités.</p>
                </div>
                
                <div className="login__wrapper-droite">
                    <div className="login__wrapper-container">
                        <h1 className="login__wrapper-title">Connexion</h1>
                        <p className="login__wrapper-subtitle">Maquette de l’espace professionnel GSB.</p>

                        <form onSubmit={handleLogin}>
                
                            <div className="form-email">
                                <input
                                    type="email"
                                    name="email"
                                    className="form-control login-input"
                                    id="email"
                                    placeholder="prenom.nom@exemple.fr"
                                    autoComplete="email"
                                    required
                                />
                                <label htmlFor="email" className="text-muted">Email</label>
                            </div>

                            <div className="form-password">
                                <input
                                    type="password"
                                    name="password"
                                    className="login-password"
                                    id="password"
                                    placeholder="Mot de passe"
                                    autoComplete="current-password"
                                    required
                                />
                                <label htmlFor="password" className="text-muted">Mot de passe</label>
                            </div>

                            <button type="submit" className="login-submit-btn" disabled={enCours}>
                                {enCours ? 'Connexion…' : 'Se connecter'} <ArrowRight color="#fff" />
                            </button>
                        </form>

                        {message && <p className="login-status" role="alert">{message}</p>}
                        <p className="login-info">
                            Accès réservé : les comptes sont créés par un administrateur GSB.
                            Pas encore de compte ? Contactez votre administrateur, ou consultez
                            la page <Link to="/compte">Mon compte</Link> une fois connecté.
                        </p>
                    </div>
                </div>
            </section>
        </>
    )
};

export default Login;
