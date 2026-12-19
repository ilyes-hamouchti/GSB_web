# Base de données GSB e-boutique

MariaDB/MySQL. Ordre d'exécution :

1. `01_schema_initial.sql` — schéma de base (catégories, produits, fournisseurs, commandes, utilisateurs...).
2. `02_extensions.sql` — ajoute le stock, le panier persistant, les adresses, les avis, la wishlist, les codes promo, le paiement simulé, les notifications, le RGPD, la journalisation et l'archivage.
3. `03_triggers.sql` — triggers de gestion de stock (vérification + décrément à la commande, recrédit à l'annulation).
4. `04_seeds_materiel_medical.sql` — stocks de départ et produits/codes promo de démonstration (aucune donnée sensible).
5. `npm install && npm run seed` (dans ce dossier) — crée les comptes utilisateurs de démo. Les mots de passe sont lus depuis `.env` (copier `.env.example`) et hachés avec bcrypt : ils ne sont **jamais** écrits en clair dans un fichier versionné, puisque ce dépôt est public.

```sh
mysql -u root -p < 01_schema_initial.sql
mysql -u root -p gsb_boutique < 02_extensions.sql
mysql -u root -p gsb_boutique < 03_triggers.sql
mysql -u root -p gsb_boutique < 04_seeds_materiel_medical.sql

cp .env.example .env   # puis éditer .env
npm install
npm run seed
```

Voir `docs/merise/` pour le MCD, le MLD et le dictionnaire de données.
