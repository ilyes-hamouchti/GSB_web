import { useCallback, useEffect, useState } from 'react';
import { AuthContext } from './AuthContext.js';
import { appelApi, definirToken, surChangementAuth, rafraichirToken } from '../api/client.js';

const ROLE_CLIENT = 1;
const ROLE_ADMIN = 2;
const ROLE_FOURNISSEUR = 3;

export function AuthProvider({ children }) {
    const [utilisateur, setUtilisateur] = useState(null);
    const [chargement, setChargement] = useState(true);

    const deconnecterLocal = useCallback(() => {
        definirToken(null);
        setUtilisateur(null);
    }, []);

    // Au chargement de l'application, on tente un rafraîchissement silencieux :
    // si le cookie httpOnly de refresh est encore valide, l'utilisateur reste connecté
    // après un rechargement de page sans qu'on ait besoin de stocker le token en clair.
    useEffect(() => {
        surChangementAuth(() => deconnecterLocal());

        (async () => {
            const token = await rafraichirToken();
            if (token) {
                try {
                    const profil = await appelApi('/auth/moi');
                    setUtilisateur(profil);
                } catch {
                    deconnecterLocal();
                }
            }
            setChargement(false);
        })();
    }, [deconnecterLocal]);

    async function connecter(email, motDePasse) {
        const reponse = await appelApi('/auth/connexion', {
            method: 'POST',
            body: { email, mot_de_passe: motDePasse },
        });
        definirToken(reponse.accessToken);
        setUtilisateur(reponse.utilisateur);
        return reponse.utilisateur;
    }

    async function deconnecter() {
        try {
            await appelApi('/auth/deconnexion', { method: 'POST' });
        } finally {
            deconnecterLocal();
        }
    }

    const estConnecte = Boolean(utilisateur);
    const estAdmin = utilisateur?.id_role === ROLE_ADMIN;
    const estFournisseur = utilisateur?.id_role === ROLE_FOURNISSEUR;

    return (
        <AuthContext.Provider value={{
            utilisateur,
            chargement,
            estConnecte,
            estAdmin,
            estFournisseur,
            connecter,
            deconnecter,
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export { ROLE_CLIENT, ROLE_ADMIN, ROLE_FOURNISSEUR };
