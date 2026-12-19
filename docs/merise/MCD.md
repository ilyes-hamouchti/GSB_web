# Modèle Conceptuel de Données (MCD)

## Démarche

Ce projet est parti d'un MPD déjà existant (`database/01_schema_initial.sql`), remonté ici vers le conceptuel plutôt que l'inverse. Cela ne change rien à la méthode Merise : le MCD reste la référence pour discuter des règles de gestion, le MLD/MPD en est la traduction technique.

## Entités et propriétés

| Entité | Propriétés principales | Identifiant |
| --- | --- | --- |
| UTILISATEUR | email, mot_de_passe_hache, nom, prenom, doit_changer_mdp, actif, date_creation | id_utilisateur |
| ROLE | libelle_role (Client, Administrateur, Fournisseur) | id_role |
| PROFESSION | libelle_profession | id_profession |
| PRODUIT | nom_produit, description_produit, image_produit, prix_ht, taux_tva, quantite_stock, actif, date_ajout, statut | id_produit |
| CATEGORIE | libelle_categorie, description_categorie | id_categorie |
| FOURNISSEUR | raison_sociale, email_contact, actif | id_fournisseur |
| COMMANDE | numero_commande, date_commande, livraison_etablissement, livraison_adresse, livraison_code_postal, livraison_ville, montant_remise | id_commande |
| STATUT_COMMANDE | libelle_statut, ordre_affichage | id_statut |
| ADRESSE | type_adresse, libelle, etablissement, adresse_ligne, code_postal, ville, pays, est_defaut | id_adresse |
| PANIER | date_maj | id_panier |
| CODE_PROMO | code, type_reduction, valeur, date_debut, date_fin, usage_max, usage_actuel, actif | id_code_promo |
| PAIEMENT | methode, montant, statut, reference_transaction, date_paiement | id_paiement |
| AVIS | note, commentaire, statut_moderation, date_avis | id_avis |
| NOTIFICATION | type_notification, message, lue, date_creation | id_notification |
| CONSENTEMENT_RGPD | type_consentement, accepte, date_consentement, adresse_ip | id_consentement |
| LOG_ACTIVITE | action, details, adresse_ip, date_action | id_log |
| NEWSLETTER | email, actif, date_inscription, date_desinscription | id_abonnement |
| ARCHIVE_COMMANDE | numero_commande, date_commande, donnees_commande_json, date_archivage | id_commande |

## Associations et cardinalités

| Association | Entités | Cardinalités | Règle de gestion |
| --- | --- | --- | --- |
| POSSEDER | UTILISATEUR — ROLE | 1,1 — 0,N | Un utilisateur a exactement un rôle ; un rôle concerne 0 à N utilisateurs. |
| EXERCER | UTILISATEUR — PROFESSION | 0,1 — 0,N | Une profession est optionnelle (ex. administrateur). |
| PASSER | UTILISATEUR — COMMANDE | 1,1 — 0,N | Une commande appartient à un seul utilisateur. |
| QUALIFIER | COMMANDE — STATUT_COMMANDE | 1,1 — 0,N | Une commande a toujours un statut courant. |
| APPLIQUER | COMMANDE — CODE_PROMO | 0,1 — 0,N | Un code promo est optionnel et réutilisable (jusqu'à `usage_max`). |
| **CONTENIR** | COMMANDE — PRODUIT | 1,N — 1,N | Association porteuse de données : `quantite`, `prix_ht_unitaire_fige`, `taux_tva_applique_fige` (prix et taux **figés** au moment de la commande, pour ne jamais modifier l'historique si le catalogue change). |
| RÈGLER | COMMANDE — PAIEMENT | 1,1 — 0,N | Plusieurs tentatives de paiement simulé possibles par commande (échec puis nouvel essai). |
| CLASSER | PRODUIT — CATEGORIE | 1,1 — 0,N | |
| FOURNIR | PRODUIT — FOURNISSEUR | 1,1 — 0,N | |
| NOTER | UTILISATEUR — PRODUIT (AVIS) | 0,N — 0,N | Un utilisateur note au plus une fois le même produit (contrainte d'unicité en MLD). |
| **SOUHAITER** | UTILISATEUR — PRODUIT | 0,N — 0,N | Wishlist, association pure sans attribut. |
| POSSÉDER_PANIER | UTILISATEUR — PANIER | 1,1 — 0,1 | Panier persistant, un par utilisateur connecté. |
| **CONTENIR_PANIER** | PANIER — PRODUIT | 1,N — 0,N | Association porteuse : `quantite` (non figée, modifiable tant que non commandé). |
| LIVRER_À | UTILISATEUR — ADRESSE | 1,1 — 0,N | |
| RECEVOIR | UTILISATEUR — NOTIFICATION | 1,1 — 0,N | |
| CONSENTIR | UTILISATEUR — CONSENTEMENT_RGPD | 0,1 — 0,N | Optionnel côté utilisateur : un consentement cookies peut être anonyme. |
| JOURNALISER | UTILISATEUR — LOG_ACTIVITE | 0,1 — 0,N | L'utilisateur peut être NULL si l'action est anonyme ou le compte supprimé. |
| S'ABONNER | UTILISATEUR — NEWSLETTER | 0,1 — 0,1 | Une inscription newsletter ne nécessite pas de compte. |

## Diagramme (Mermaid)

```mermaid
erDiagram
    UTILISATEUR ||--|| ROLE : "a"
    UTILISATEUR |o--o{ PROFESSION : "exerce"
    UTILISATEUR ||--o{ COMMANDE : "passe"
    UTILISATEUR ||--o{ ADRESSE : "enregistre"
    UTILISATEUR |o--o| PANIER : "possède"
    UTILISATEUR ||--o{ NOTIFICATION : "reçoit"
    UTILISATEUR |o--o{ CONSENTEMENT_RGPD : "consent"
    UTILISATEUR |o--o{ LOG_ACTIVITE : "génère"
    UTILISATEUR }o--o{ PRODUIT : "note (AVIS)"
    UTILISATEUR }o--o{ PRODUIT : "souhaite (WISHLIST)"

    COMMANDE ||--|| STATUT_COMMANDE : "a pour statut"
    COMMANDE |o--o{ CODE_PROMO : "applique"
    COMMANDE }o--o{ PRODUIT : "contient (CONSERVER)"
    COMMANDE ||--o{ PAIEMENT : "règle"

    PANIER }o--o{ PRODUIT : "contient"

    PRODUIT }o--|| CATEGORIE : "appartient à"
    PRODUIT }o--|| FOURNISSEUR : "fourni par"
```

## Entités manquantes du cahier des charges initial (ajoutées ici)

Le MPD fourni au départ couvrait déjà `Utilisateur`, `Rôle`, `Produit`, `Catégorie`, `Commande`, `LigneCommande` (=`conserver`), `Fournisseur`, `Profession`, `StatutCommande`. Ce document ajoute `Adresse`, `Paiement`, `Avis`, `Archive`, `ConsentementRGPD`, `LogActivité`, `CodePromo`, `Newsletter`, `Panier`/`PanierLigne`, `Wishlist`, `Notification` pour couvrir la liste complète attendue.
