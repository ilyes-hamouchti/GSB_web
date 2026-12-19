# Dictionnaire de données

Toutes les tables sont en `InnoDB`, charset `utf8mb4_unicode_ci`. Les colonnes marquées **PK** sont clé primaire (ou partie d'une clé composite), **FK** clé étrangère.

## utilisateur

| Colonne | Type | Contraintes | Description |
| --- | --- | --- | --- |
| id_utilisateur | INT | PK, AUTO_INCREMENT | |
| email | VARCHAR(255) | UNIQUE, NOT NULL | Identifiant de connexion |
| mot_de_passe_hache | VARCHAR(255) | NOT NULL | Hash bcrypt, jamais le mot de passe en clair |
| nom, prenom | VARCHAR(100) | nullable | |
| doit_changer_mdp | TINYINT(1) | défaut 0 | Forcer un changement (ex. après réinitialisation admin) |
| actif | TINYINT(1) | défaut 1 | Désactivation sans suppression |
| date_creation | DATETIME | défaut CURRENT_TIMESTAMP | |
| id_role | INT | FK → role, NOT NULL | |
| id_profession | INT | FK → profession, nullable | |

## role / profession / statut_commande

Tables de référence simples (`id`, `libelle`). `statut_commande` ajoute `ordre_affichage` pour trier les étapes (En attente → Validée → En préparation → Expédiée → Livrée → Annulée).

## categorie / fournisseur

| Table | Colonnes clés | Remarque |
| --- | --- | --- |
| categorie | libelle_categorie, description_categorie | Catégories plates (pas de hiérarchie dans le schéma initial) |
| fournisseur | raison_sociale, email_contact, actif, id_utilisateur (FK, nullable) | `id_utilisateur` relie un fournisseur à un compte ayant le rôle Fournisseur, pour son espace dédié |

## produit

| Colonne | Type | Contraintes | Description |
| --- | --- | --- | --- |
| id_produit | INT | PK | |
| nom_produit | VARCHAR(150) | NOT NULL | |
| description_produit | TEXT | nullable | |
| image_produit | VARCHAR(255) | nullable | Chemin de l'image |
| prix_ht | DECIMAL(10,2) | NOT NULL | |
| taux_tva | DECIMAL(5,2) | NOT NULL | 20.00 ou 5.50 (matériel/consommables de santé) |
| quantite_stock | INT | défaut 0 | Décrémenté par trigger à la commande |
| actif | TINYINT(1) | défaut 1 | |
| date_ajout | DATETIME | défaut CURRENT_TIMESTAMP | |
| statut | VARCHAR(50) | nullable | Libellé libre affiché ("Disponible", "Rupture de stock"...) |
| id_categorie | INT | FK → categorie, NOT NULL | |
| id_fournisseur | INT | FK → fournisseur, NOT NULL | |

## commande / conserver / statut

| Table | Colonnes clés | Remarque |
| --- | --- | --- |
| commande | numero_commande (UNIQUE), date_commande, livraison_* (snapshot adresse), id_code_promo (FK nullable), montant_remise, id_utilisateur (FK), id_statut (FK) | L'adresse de livraison est recopiée en texte au moment de la commande, indépendamment de la table `adresse` |
| conserver | id_commande + id_produit (PK composite), quantite, prix_ht_unitaire_fige, taux_tva_applique_fige | Ligne de commande ; prix et TVA **figés** |

## adresse

id_adresse (PK), id_utilisateur (FK), type_adresse (ENUM livraison/facturation), libelle, etablissement, adresse_ligne, code_postal, ville, pays, est_defaut.

## panier / panier_ligne

Panier persistant côté serveur pour les comptes connectés (un panier par utilisateur, `UNIQUE(id_utilisateur)`). `panier_ligne` est la clé composite (id_panier, id_produit) + quantite (`CHECK quantite > 0`).

## code_promo

code (UNIQUE), type_reduction (ENUM pourcentage/montant), valeur, date_debut, date_fin (`CHECK date_fin >= date_debut`), usage_max (nullable = illimité), usage_actuel, actif.

## paiement

Simulation uniquement (aucune vraie transaction bancaire). methode (ENUM carte_simulee/virement_simule), montant, statut (ENUM en_attente/valide/echoue), reference_transaction (UNIQUE), date_paiement, id_commande (FK).

## avis

id_avis (PK, clé auto-incrémentée), id_produit + id_utilisateur (FK, `UNIQUE` ensemble — un seul avis par client et par produit, distinct de la PK), note (`CHECK BETWEEN 1 AND 5`), commentaire, statut_moderation (ENUM en_attente/approuve/rejete), date_avis.

## wishlist

Clé composite (id_utilisateur, id_produit), date_ajout. Association pure, sans attribut métier.

## notification

id_utilisateur (FK), type_notification (texte libre côté métier : commande_expediee, stock_faible...), message, lue, date_creation.

## consentement_rgpd

id_utilisateur (FK, nullable pour un visiteur anonyme), identifiant_anonyme (cookie technique si non connecté), type_consentement (ENUM cookies_analytiques/cookies_marketing/newsletter/profilage), accepte, date_consentement, adresse_ip.

## log_activite

Audit trail : id_utilisateur (FK, nullable), action (texte libre : connexion_echouee, commande_validee, compte_desactive...), details, adresse_ip, date_action. Index sur (action, date_action) pour les requêtes de supervision.

## newsletter

email (UNIQUE, peut exister sans compte), id_utilisateur (FK, nullable), actif, date_inscription, date_desinscription.

## archive_commande / archive_log

`archive_commande` conserve un **snapshot JSON** complet de la commande (entête + lignes) au moment de l'archivage, dans une table séparée des tables actives (conformément au cahier des charges). `archive_log` trace chaque opération d'archivage/restauration avec l'administrateur responsable.
