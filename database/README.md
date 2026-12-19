# Base de données GSB e-boutique

MariaDB/MySQL. Ordre d'exécution :

1. `01_schema_initial.sql` — schéma de base (catégories, produits, fournisseurs, commandes, utilisateurs...).
2. `02_extensions.sql` — ajoute le stock, le panier persistant, les adresses, les avis, la wishlist, les codes promo, le paiement simulé, les notifications, le RGPD, la journalisation et l'archivage.
3. `03_triggers.sql` — triggers de gestion de stock (vérification + décrément à la commande, recrédit à l'annulation).
4. `04_seeds_materiel_medical.sql` — stocks de départ et produits/codes promo de démonstration (aucune donnée sensible).
5. `05_auth_securite.sql` — colonnes de blocage de compte, réinitialisation de mot de passe, dernière connexion.
6. `06_index_recherche.sql` — index FULLTEXT pour la recherche produit.
7. `07_contrainte_email_unique.sql` — ajoute la contrainte d'unicité manquante sur `utilisateur.email` (trouvée lors d'une relecture de sécurité : sans elle, `seed.js` duplique le compte admin à chaque exécution au lieu de le mettre à jour, voir le commentaire en tête de ce fichier).
8. `npm install && npm run seed` (dans ce dossier) — crée les comptes utilisateurs de démo. Les mots de passe sont lus depuis `.env` (copier `.env.example`) et hachés avec bcrypt : ils ne sont **jamais** écrits en clair dans un fichier versionné, puisque ce dépôt est public.

**Important** : toujours exécuter les fichiers `.sql` avec `--default-character-set=utf8mb4`, sans quoi le client `mysql` utilise un charset par défaut qui corrompt les accents (testé : "Blouse à usage unique" devient "Blouse Ã  usage unique" sans ce réglage, alors que les fichiers sont bien en UTF-8).

```sh
mysql -u root -p --default-character-set=utf8mb4 -e "CREATE DATABASE gsb_boutique CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p --default-character-set=utf8mb4 gsb_boutique < 01_schema_initial.sql
mysql -u root -p --default-character-set=utf8mb4 gsb_boutique < 02_extensions.sql
mysql -u root -p --default-character-set=utf8mb4 gsb_boutique < 03_triggers.sql
mysql -u root -p --default-character-set=utf8mb4 gsb_boutique < 04_seeds_materiel_medical.sql
mysql -u root -p --default-character-set=utf8mb4 gsb_boutique < 05_auth_securite.sql
mysql -u root -p --default-character-set=utf8mb4 gsb_boutique < 06_index_recherche.sql
mysql -u root -p --default-character-set=utf8mb4 gsb_boutique < 07_contrainte_email_unique.sql

cp .env.example .env   # puis éditer .env
npm install
npm run seed
```

Ces 7 scripts et le seed ont été testés de bout en bout (schéma, triggers de stock, API, relance du seed) pendant le développement.

Voir `docs/merise/` pour le MCD, le MLD et le dictionnaire de données.
