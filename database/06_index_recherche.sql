-- Index FULLTEXT pour la recherche produit (MATCH...AGAINST), utilisé
-- par GET /api/produits?recherche=.... Supporté par InnoDB depuis MySQL 5.6 / MariaDB 10.0.5.
ALTER TABLE `produit` ADD FULLTEXT INDEX `ftx_produit_recherche` (`nom_produit`, `description_produit`);
