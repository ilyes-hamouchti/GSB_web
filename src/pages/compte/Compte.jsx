import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ShoppingBag, ShoppingCart, Trash2, Download, Star } from 'lucide-react';
import Header from '../../components/Header.jsx';
import Footer from '../../components/Footer.jsx';
import { useAuth } from '../../context/AuthContext.js';
import { modifierProfil, exporterMesDonnees, supprimerMonCompte } from '../../api/compte.js';
import { listerMesAdresses, creerAdresse, definirAdresseParDefaut, supprimerAdresse } from '../../api/adresses.js';
import './Compte.css';

const COMPTE_STORAGE_KEY = 'gsb-compte';
const dateFormattee = new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
});

// --- Section « commentaires » : simple bloc de notes personnelles de démonstration,
// conservé en local car il ne correspond à aucune entité métier du schéma de données
// (à ne pas confondre avec les avis produits, eux bien réels, affichés sur chaque fiche).
function donneesInitialesCommentaires() {
    return { commentaires: [], erreur: '' };
}

function lireCommentaires() {
    try {
        const contenu = window.localStorage.getItem(COMPTE_STORAGE_KEY);
        if (!contenu) return donneesInitialesCommentaires();
        const sauvegarde = JSON.parse(contenu);
        const commentaires = Array.isArray(sauvegarde?.commentaires)
            ? sauvegarde.commentaires.filter((c) => c && typeof c.id === 'number' && typeof c.texte === 'string' && !Number.isNaN(Date.parse(c.date)))
            : [];
        return { commentaires, erreur: '' };
    } catch {
        return { ...donneesInitialesCommentaires(), erreur: 'Les notes locales sont indisponibles sur ce navigateur.' };
    }
}

function NotesPersonnelles() {
    const [etat, setEtat] = useState(lireCommentaires);
    const [texte, setTexte] = useState('');

    function sauvegarder(commentaires) {
        try {
            window.localStorage.setItem(COMPTE_STORAGE_KEY, JSON.stringify({ commentaires }));
            setEtat({ commentaires, erreur: '' });
        } catch {
            setEtat({ commentaires, erreur: 'Enregistrement local indisponible.' });
        }
    }

    function ajouter(event) {
        event.preventDefault();
        const valeur = texte.trim();
        if (!valeur) return;
        sauvegarder([{ id: Date.now(), texte: valeur, date: new Date().toISOString() }, ...etat.commentaires]);
        setTexte('');
    }

    function supprimer(id) {
        sauvegarder(etat.commentaires.filter((c) => c.id !== id));
    }

    return (
        <section className="account-card account-card--comments">
            <h2>Notes personnelles</h2>
            <p className="account-card__description">
                Un pense-bête local à cet appareil (ne correspond à aucune donnée du compte serveur).
            </p>
            <form className="comment-form" onSubmit={ajouter}>
                <label htmlFor="account-comment">Votre note</label>
                <textarea
                    id="account-comment"
                    rows="4"
                    maxLength={500}
                    required
                    value={texte}
                    onChange={(e) => setTexte(e.target.value)}
                    placeholder="Écrivez une note (500 caractères maximum)"
                />
                <div className="comment-form__footer">
                    <span>{texte.length}/500</span>
                    <button className="account-form__submit" type="submit">Ajouter</button>
                </div>
            </form>

            {etat.erreur && <p className="account-page__error" role="status">{etat.erreur}</p>}

            {etat.commentaires.length === 0 ? (
                <p className="account-comments__empty">Aucune note enregistrée.</p>
            ) : (
                <ul className="account-comments">
                    {etat.commentaires.map((c) => (
                        <li className="account-comment" key={c.id}>
                            <div>
                                <time dateTime={c.date}>{dateFormattee.format(new Date(c.date))}</time>
                                <p>{c.texte}</p>
                            </div>
                            <button className="account-comment__delete" type="button" aria-label="Supprimer cette note" onClick={() => supprimer(c.id)}>
                                <Trash2 size={16} aria-hidden="true" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}

function FormulaireAdresse({ onCree }) {
    const [valeurs, setValeurs] = useState({ libelle: '', adresse_ligne: '', code_postal: '', ville: '', etablissement: '' });
    const [erreur, setErreur] = useState('');
    const [enCours, setEnCours] = useState(false);

    async function soumettre(event) {
        event.preventDefault();
        setErreur('');
        setEnCours(true);
        try {
            await creerAdresse(valeurs);
            setValeurs({ libelle: '', adresse_ligne: '', code_postal: '', ville: '', etablissement: '' });
            onCree();
        } catch (err) {
            setErreur(err.message || "Impossible d'ajouter cette adresse.");
        } finally {
            setEnCours(false);
        }
    }

    return (
        <form className="account-form" onSubmit={soumettre}>
            <label htmlFor="adresse-libelle">Libellé (ex. « Cabinet »)</label>
            <input id="adresse-libelle" type="text" value={valeurs.libelle} onChange={(e) => setValeurs({ ...valeurs, libelle: e.target.value })} />

            <label htmlFor="adresse-etablissement">Établissement (facultatif)</label>
            <input id="adresse-etablissement" type="text" value={valeurs.etablissement} onChange={(e) => setValeurs({ ...valeurs, etablissement: e.target.value })} />

            <label htmlFor="adresse-ligne">Adresse</label>
            <input id="adresse-ligne" type="text" required value={valeurs.adresse_ligne} onChange={(e) => setValeurs({ ...valeurs, adresse_ligne: e.target.value })} />

            <label htmlFor="adresse-cp">Code postal</label>
            <input id="adresse-cp" type="text" required pattern="\d{5}" value={valeurs.code_postal} onChange={(e) => setValeurs({ ...valeurs, code_postal: e.target.value })} />

            <label htmlFor="adresse-ville">Ville</label>
            <input id="adresse-ville" type="text" required value={valeurs.ville} onChange={(e) => setValeurs({ ...valeurs, ville: e.target.value })} />

            {erreur && <p className="account-page__error" role="alert">{erreur}</p>}
            <button className="account-form__submit" type="submit" disabled={enCours}>
                {enCours ? 'Ajout…' : 'Ajouter cette adresse'}
            </button>
        </form>
    );
}

function CompteConnecte({ utilisateur }) {
    const [profil, setProfil] = useState(utilisateur);
    const [formulaireProfil, setFormulaireProfil] = useState({ nom: utilisateur.nom ?? '', prenom: utilisateur.prenom ?? '' });
    const [messageProfil, setMessageProfil] = useState('');

    const [adresses, setAdresses] = useState([]);
    const [chargementAdresses, setChargementAdresses] = useState(true);

    const [messageRgpd, setMessageRgpd] = useState('');
    const navigate = useNavigate();
    const { deconnecter } = useAuth();

    function rafraichirAdresses() {
        setChargementAdresses(true);
        listerMesAdresses().then(setAdresses).finally(() => setChargementAdresses(false));
    }

    useEffect(() => { rafraichirAdresses(); }, []);

    async function enregistrerProfil(event) {
        event.preventDefault();
        setMessageProfil('');
        try {
            await modifierProfil(formulaireProfil);
            setProfil({ ...profil, ...formulaireProfil });
            setMessageProfil('Profil mis à jour.');
        } catch (err) {
            setMessageProfil(err.message || 'Impossible de mettre à jour le profil.');
        }
    }

    async function basculerParDefaut(id) {
        await definirAdresseParDefaut(id);
        rafraichirAdresses();
    }

    async function retirerAdresse(id) {
        await supprimerAdresse(id);
        rafraichirAdresses();
    }

    async function exporter() {
        setMessageRgpd('');
        try {
            const donnees = await exporterMesDonnees();
            const blob = new Blob([JSON.stringify(donnees, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const lien = document.createElement('a');
            lien.href = url;
            lien.download = 'mes-donnees-gsb.json';
            lien.click();
            URL.revokeObjectURL(url);
        } catch (err) {
            setMessageRgpd(err.message || "Impossible d'exporter vos données.");
        }
    }

    async function supprimerCompte() {
        if (!window.confirm('Supprimer définitivement votre compte ? Vos données personnelles seront anonymisées (vos commandes passées sont conservées à des fins comptables).')) {
            return;
        }
        try {
            await supprimerMonCompte();
            await deconnecter();
            navigate('/');
        } catch (err) {
            setMessageRgpd(err.message || 'Impossible de supprimer le compte.');
        }
    }

    return (
        <>
            <p className="account-page__notice">
                Connecté en tant que <strong>{profil.email}</strong>.
            </p>

            <div className="account-page__grid">
                <section className="account-card">
                    <h2>Informations du profil</h2>
                    <form className="account-form" onSubmit={enregistrerProfil}>
                        <label htmlFor="account-email">Adresse e-mail</label>
                        <input id="account-email" type="email" value={profil.email} disabled />

                        <label htmlFor="account-prenom">Prénom</label>
                        <input
                            id="account-prenom"
                            type="text"
                            value={formulaireProfil.prenom}
                            onChange={(e) => setFormulaireProfil({ ...formulaireProfil, prenom: e.target.value })}
                        />

                        <label htmlFor="account-nom">Nom</label>
                        <input
                            id="account-nom"
                            type="text"
                            value={formulaireProfil.nom}
                            onChange={(e) => setFormulaireProfil({ ...formulaireProfil, nom: e.target.value })}
                        />

                        <button className="account-form__submit" type="submit">Enregistrer le profil</button>
                        {messageProfil && <p className="account-page__status" role="status">{messageProfil}</p>}
                    </form>
                </section>

                <section className="account-card">
                    <h2>Mes adresses</h2>
                    {chargementAdresses ? (
                        <p className="account-card__description">Chargement…</p>
                    ) : (
                        <>
                            {adresses.length === 0 ? (
                                <p className="account-comments__empty">Aucune adresse enregistrée.</p>
                            ) : (
                                <ul className="account-comments">
                                    {adresses.map((a) => (
                                        <li className="account-comment" key={a.id_adresse}>
                                            <div>
                                                <time>{a.libelle || 'Adresse'}{a.est_defaut ? ' — par défaut' : ''}</time>
                                                <p>{a.adresse_ligne}, {a.code_postal} {a.ville}</p>
                                            </div>
                                            <div style={{ display: 'flex', gap: '0.4rem' }}>
                                                {!a.est_defaut && (
                                                    <button className="account-comment__delete" type="button" title="Définir par défaut" onClick={() => basculerParDefaut(a.id_adresse)}>
                                                        <Star size={16} aria-hidden="true" />
                                                    </button>
                                                )}
                                                <button className="account-comment__delete" type="button" aria-label="Supprimer cette adresse" onClick={() => retirerAdresse(a.id_adresse)}>
                                                    <Trash2 size={16} aria-hidden="true" />
                                                </button>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            )}
                            <div style={{ marginTop: '1rem' }}>
                                <FormulaireAdresse onCree={rafraichirAdresses} />
                            </div>
                        </>
                    )}
                </section>

                <section className="account-card">
                    <h2>Vos droits RGPD</h2>
                    <p className="account-card__description">
                        Droit d'accès : récupérez une copie de toutes vos données. Droit à l'effacement : votre
                        compte est anonymisé (vos commandes passées sont conservées pour des raisons comptables et légales).
                    </p>
                    <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                        <button className="account-form__submit" type="button" onClick={exporter}>
                            <Download size={14} aria-hidden="true" style={{ marginRight: '0.3rem' }} />
                            Exporter mes données
                        </button>
                        <button
                            type="button"
                            onClick={supprimerCompte}
                            style={{ padding: '0.65rem 0.85rem', border: '1px solid #ad3b3b', borderRadius: 7, background: '#fff', color: '#ad3b3b', fontWeight: 600, cursor: 'pointer' }}
                        >
                            Supprimer mon compte
                        </button>
                    </div>
                    {messageRgpd && <p className="account-page__error" role="alert">{messageRgpd}</p>}
                </section>

                <NotesPersonnelles />
            </div>
        </>
    );
}

function CompteInvite() {
    return (
        <>
            <p className="account-page__notice">
                Vous n'êtes pas connecté. <Link to="/login" state={{ depuis: '/compte' }}>Connectez-vous</Link> pour
                accéder à votre profil, vos adresses et vos droits RGPD réels.
            </p>
            <div className="account-page__grid">
                <NotesPersonnelles />
            </div>
        </>
    );
}

function Compte() {
    const { estConnecte, utilisateur, chargement } = useAuth();

    return (
        <>
            <Header />
            <main className="account-page">
                <div className="account-page__heading">
                    <h1>Mon compte</h1>
                    <p>Gérez vos informations, vos adresses et vos droits sur vos données.</p>
                </div>

                {!chargement && (estConnecte ? <CompteConnecte utilisateur={utilisateur} /> : <CompteInvite />)}

                <nav className="account-shortcuts" aria-label="Accès rapides">
                    <Link to="/commandes">
                        <ShoppingBag size={18} aria-hidden="true" />
                        Consulter mes commandes
                    </Link>
                    <Link to="/panier">
                        <ShoppingCart size={18} aria-hidden="true" />
                        Voir mon panier
                    </Link>
                </nav>
            </main>
            <Footer />
        </>
    );
}

export default Compte;
