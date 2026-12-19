# Modèle Logique de Données (MLD)

Notation : `Table (colonne1, colonne2, #cle_etrangere, ...)`, clé primaire soulignée en **gras**, `#` devant une clé étrangère.

```
ROLE (#id_role, libelle_role)

PROFESSION (#id_profession, libelle_profession)

UTILISATEUR (#id_utilisateur, email, mot_de_passe_hache, nom, prenom,
             doit_changer_mdp, actif, date_creation,
             ##id_role, ##id_profession)

STATUT_COMMANDE (#id_statut, libelle_statut, ordre_affichage)

CODE_PROMO (#id_code_promo, code, type_reduction, valeur,
            date_debut, date_fin, usage_max, usage_actuel, actif)

CATEGORIE (#id_categorie, libelle_categorie, description_categorie)

FOURNISSEUR (#id_fournisseur, raison_sociale, email_contact, actif,
             ##id_utilisateur)

PRODUIT (#id_produit, nom_produit, description_produit, image_produit,
         prix_ht, taux_tva, quantite_stock, actif, date_ajout, statut,
         ##id_categorie, ##id_fournisseur)

COMMANDE (#id_commande, numero_commande, date_commande,
          livraison_etablissement, livraison_adresse,
          livraison_code_postal, livraison_ville, montant_remise,
          ##id_utilisateur, ##id_statut, ##id_code_promo)

CONSERVER (##id_commande, ##id_produit, quantite,
           prix_ht_unitaire_fige, taux_tva_applique_fige)
           -- clé primaire composite (id_commande, id_produit)

PAIEMENT (#id_paiement, methode, montant, statut,
          reference_transaction, date_paiement, ##id_commande)

ADRESSE (#id_adresse, type_adresse, libelle, etablissement,
         adresse_ligne, code_postal, ville, pays, est_defaut,
         ##id_utilisateur)

PANIER (#id_panier, date_maj, ##id_utilisateur [UNIQUE])

PANIER_LIGNE (##id_panier, ##id_produit, quantite)
              -- clé primaire composite (id_panier, id_produit)

AVIS (#id_avis, note, commentaire, statut_moderation, date_avis,
      ##id_produit, ##id_utilisateur)
      -- UNIQUE (id_produit, id_utilisateur)

WISHLIST (##id_utilisateur, ##id_produit, date_ajout)
          -- clé primaire composite (id_utilisateur, id_produit)

NOTIFICATION (#id_notification, type_notification, message, lue,
              date_creation, ##id_utilisateur)

CONSENTEMENT_RGPD (#id_consentement, identifiant_anonyme,
                   type_consentement, accepte, date_consentement,
                   adresse_ip, ##id_utilisateur [nullable])

LOG_ACTIVITE (#id_log, action, details, adresse_ip, date_action,
              ##id_utilisateur [nullable])

NEWSLETTER (#id_abonnement, email [UNIQUE], actif, date_inscription,
            date_desinscription, ##id_utilisateur [nullable])

ARCHIVE_COMMANDE (#id_commande, numero_commande, date_commande,
                   donnees_commande_json, date_archivage,
                   ##id_utilisateur, ##id_statut)

ARCHIVE_LOG (#id_archive_log, type_archive, id_reference, action,
             date_action, ##id_utilisateur_responsable)
```

## Règles de gestion traduites au niveau logique

1. **Prix figés** : `conserver.prix_ht_unitaire_fige` et `taux_tva_applique_fige` sont recopiés depuis `produit` au moment de l'insertion et ne sont plus jamais mis à jour, même si `produit.prix_ht` change ensuite. Le total d'une commande passée ne bouge donc jamais rétroactivement.
2. **Stock jamais négatif** : contrôlé par un trigger `BEFORE INSERT` sur `conserver` (voir `database/03_triggers.sql`), pas uniquement côté applicatif — une insertion directe en base ne peut pas non plus créer un stock négatif.
3. **Un panier par utilisateur** : contrainte `UNIQUE` sur `panier.id_utilisateur`.
4. **Un avis par utilisateur et par produit** : contrainte `UNIQUE (id_produit, id_utilisateur)` sur `avis`.
5. **Suppression en cascade raisonnée (garde-fou en base, pas le chemin utilisé par l'application)** : `ON DELETE CASCADE` supprime `adresse`, `panier`, `avis`, `wishlist` d'un `utilisateur` et `ON DELETE SET NULL` préserve `log_activite`, `consentement_rgpd` et `newsletter` si la ligne `utilisateur` est un jour vraiment supprimée (ex. purge manuelle en base). **Mais en pratique, l'API n'exécute jamais ce `DELETE`** : le droit à l'effacement (`DELETE /api/rgpd/compte`, voir `server/controllers/rgpd.controller.js`) anonymise le compte en le gardant (email/nom/prénom écrasés, mot de passe rendu inutilisable, `actif = 0`) plutôt que de le supprimer, pour ne pas casser l'intégrité de l'historique de `commande` déjà facturé (aucun `ON DELETE` n'est d'ailleurs défini sur `fk_commande_utilisateur`, précisément pour qu'une suppression directe soit bloquée). Les `adresse`, `panier`, `avis`, `wishlist`, `notification` sont supprimés explicitement par le contrôleur (pas par la cascade SQL, qui ne se déclenche pas puisqu'il n'y a pas de `DELETE FROM utilisateur`), et `log_activite`/`consentement_rgpd` restent liés à l'`id_utilisateur` anonymisé plutôt que d'être mis à `NULL`.
6. **Code promo borné dans le temps et en usage** : `date_fin >= date_debut` (contrainte `CHECK`), et `usage_actuel` incrémenté par l'application à chaque commande validée qui l'utilise (jamais au-delà de `usage_max`).
