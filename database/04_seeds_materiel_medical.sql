-- =====================================================================
-- GSB E-Boutique — Données de démonstration (matériel médical)
-- =====================================================================
-- Complète les données déjà présentes dans 01_schema_initial.sql
-- (catégories, produits, fournisseurs, professions, rôles, statuts).
-- Ne contient volontairement AUCUN compte utilisateur ni mot de passe :
-- les comptes de démonstration sont créés par `node database/seed.js`,
-- qui hache les mots de passe avec bcrypt au moment de l'exécution
-- plutôt que de les stocker en clair (ou en hash figé) dans un script
-- SQL versionné sur un dépôt public.
-- =====================================================================

START TRANSACTION;

-- Stock de départ pour les produits déjà seedés (id_produit 1 à 10).
UPDATE `produit` SET `quantite_stock` = 25 WHERE `id_produit` = 1;  -- Tensiomètre électronique
UPDATE `produit` SET `quantite_stock` = 18 WHERE `id_produit` = 2;  -- Stéthoscope professionnel
UPDATE `produit` SET `quantite_stock` = 60 WHERE `id_produit` = 3;  -- Thermomètre numérique
UPDATE `produit` SET `quantite_stock` = 40 WHERE `id_produit` = 4;  -- Oxymètre de pouls
UPDATE `produit` SET `quantite_stock` = 200 WHERE `id_produit` = 5; -- Gants nitrile
UPDATE `produit` SET `quantite_stock` = 150 WHERE `id_produit` = 6; -- Masques chirurgicaux
UPDATE `produit` SET `quantite_stock` = 90 WHERE `id_produit` = 7;  -- Gel hydroalcoolique
UPDATE `produit` SET `quantite_stock` = 5 WHERE `id_produit` = 8;   -- Pansements stériles (volontairement bas : démo rupture de stock)
UPDATE `produit` SET `quantite_stock` = 110 WHERE `id_produit` = 9; -- Compresses stériles
UPDATE `produit` SET `quantite_stock` = 8 WHERE `id_produit` = 10;  -- Balance médicale

-- Quelques produits supplémentaires pour enrichir le catalogue de démo.
INSERT INTO `produit`
  (`nom_produit`, `description_produit`, `image_produit`, `prix_ht`, `taux_tva`, `actif`, `quantite_stock`, `statut`, `id_categorie`, `id_fournisseur`)
VALUES
  ('Lecteur de glycémie', 'Lecteur de glycémie avec 10 bandelettes et 10 lancettes incluses.', '/favicon.svg', 34.17, 20.00, 1, 22, 'Disponible', 1, 1),
  ('Otoscope LED', 'Otoscope à LED avec 5 spéculums réutilisables, pour cabinet médical.', '/favicon.svg', 58.33, 20.00, 1, 10, 'Disponible', 1, 1),
  ('Charlottes jetables', 'Lot de 100 charlottes jetables non tissées.', '/favicon.svg', 6.67, 20.00, 1, 300, 'Disponible', 3, 3),
  ('Blouse à usage unique', 'Lot de 10 blouses à usage unique non tissées, résistantes aux projections.', '/favicon.svg', 24.58, 20.00, 1, 0, 'Rupture de stock', 4, 2),
  ('Champ opératoire stérile', 'Champ opératoire stérile absorbant, 75x90 cm, boîte de 25.', '/favicon.svg', 42.08, 5.50, 1, 35, 'Disponible', 2, 2);

-- Codes promo de démonstration (non sensibles, publics par nature).
INSERT INTO `code_promo` (`code`, `type_reduction`, `valeur`, `date_debut`, `date_fin`, `usage_max`, `usage_actuel`, `actif`) VALUES
  ('BIENVENUE10', 'pourcentage', 10.00, '2026-01-01', '2027-12-31', NULL, 0, 1),
  ('GSB5', 'montant', 5.00, '2026-11-01', '2027-01-31', 500, 0, 1);

COMMIT;
