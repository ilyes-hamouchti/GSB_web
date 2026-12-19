-- =====================================================================
-- GSB E-Boutique — Extensions du schéma initial (01_schema_initial.sql)
-- =====================================================================
-- Objectif : compléter le MPD fourni avec les entités manquantes par
-- rapport au cahier des charges (gestion de stock, panier persistant,
-- paiement simulé, avis, wishlist, codes promo, notifications, RGPD,
-- journalisation et archivage) sans toucher à ce qui existe déjà.
--
-- À exécuter après 01_schema_initial.sql, avant 03_triggers.sql et
-- 04_seeds_materiel_medical.sql.
-- =====================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";

-- ---------------------------------------------------------------------
-- 1. Gestion de stock sur `produit`
-- ---------------------------------------------------------------------
-- Le programme du BTS prévoit explicitement un trigger de gestion de
-- stock sur le panier/les commandes : il faut donc une colonne de stock.
ALTER TABLE `produit`
  ADD COLUMN `quantite_stock` INT(11) NOT NULL DEFAULT 0 AFTER `actif`;

-- ---------------------------------------------------------------------
-- 2. Adresses réutilisables des utilisateurs
-- ---------------------------------------------------------------------
-- `commande` garde ses colonnes `livraison_*` en texte : c'est voulu,
-- comme pour les prix figés dans `conserver`, pour ne jamais modifier
-- une commande passée si l'utilisateur change une adresse enregistrée.
-- `adresse` sert uniquement à proposer/pré-remplir une adresse au
-- moment de la commande.
CREATE TABLE `adresse` (
  `id_adresse` INT(11) NOT NULL AUTO_INCREMENT,
  `id_utilisateur` INT(11) NOT NULL,
  `type_adresse` ENUM('livraison','facturation') NOT NULL DEFAULT 'livraison',
  `libelle` VARCHAR(100) DEFAULT NULL COMMENT 'Ex. "Cabinet", "Domicile"',
  `etablissement` VARCHAR(150) DEFAULT NULL,
  `adresse_ligne` VARCHAR(255) NOT NULL,
  `code_postal` VARCHAR(5) NOT NULL,
  `ville` VARCHAR(100) NOT NULL,
  `pays` VARCHAR(100) NOT NULL DEFAULT 'France',
  `est_defaut` TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id_adresse`),
  KEY `fk_adresse_utilisateur` (`id_utilisateur`),
  CONSTRAINT `fk_adresse_utilisateur` FOREIGN KEY (`id_utilisateur`) REFERENCES `utilisateur` (`id_utilisateur`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 3. Panier persistant côté serveur (pour les utilisateurs connectés)
-- ---------------------------------------------------------------------
-- Le frontend garde un panier en localStorage pour les visiteurs non
-- connectés ; pour un compte connecté, le panier est aussi conservé
-- côté serveur afin de survivre à un changement d'appareil.
CREATE TABLE `panier` (
  `id_panier` INT(11) NOT NULL AUTO_INCREMENT,
  `id_utilisateur` INT(11) NOT NULL,
  `date_maj` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_panier`),
  UNIQUE KEY `uq_panier_utilisateur` (`id_utilisateur`),
  CONSTRAINT `fk_panier_utilisateur` FOREIGN KEY (`id_utilisateur`) REFERENCES `utilisateur` (`id_utilisateur`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `panier_ligne` (
  `id_panier` INT(11) NOT NULL,
  `id_produit` INT(11) NOT NULL,
  `quantite` INT(11) NOT NULL,
  PRIMARY KEY (`id_panier`, `id_produit`),
  KEY `fk_panier_ligne_produit` (`id_produit`),
  CONSTRAINT `fk_panier_ligne_panier` FOREIGN KEY (`id_panier`) REFERENCES `panier` (`id_panier`) ON DELETE CASCADE,
  CONSTRAINT `fk_panier_ligne_produit` FOREIGN KEY (`id_produit`) REFERENCES `produit` (`id_produit`),
  CONSTRAINT `chk_panier_ligne_quantite` CHECK (`quantite` > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 4. Codes promo (appliqués à une commande)
-- ---------------------------------------------------------------------
CREATE TABLE `code_promo` (
  `id_code_promo` INT(11) NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(30) NOT NULL,
  `type_reduction` ENUM('pourcentage','montant') NOT NULL,
  `valeur` DECIMAL(10,2) NOT NULL,
  `date_debut` DATE NOT NULL,
  `date_fin` DATE NOT NULL,
  `usage_max` INT(11) DEFAULT NULL COMMENT 'NULL = illimité',
  `usage_actuel` INT(11) NOT NULL DEFAULT 0,
  `actif` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id_code_promo`),
  UNIQUE KEY `uq_code_promo_code` (`code`),
  CONSTRAINT `chk_code_promo_dates` CHECK (`date_fin` >= `date_debut`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE `commande`
  ADD COLUMN `id_code_promo` INT(11) DEFAULT NULL AFTER `id_statut`,
  ADD COLUMN `montant_remise` DECIMAL(10,2) NOT NULL DEFAULT 0.00 AFTER `id_code_promo`,
  ADD KEY `fk_commande_code_promo` (`id_code_promo`),
  ADD CONSTRAINT `fk_commande_code_promo` FOREIGN KEY (`id_code_promo`) REFERENCES `code_promo` (`id_code_promo`);

-- ---------------------------------------------------------------------
-- 5. Paiement simulé (sandbox, aucun vrai paiement)
-- ---------------------------------------------------------------------
CREATE TABLE `paiement` (
  `id_paiement` INT(11) NOT NULL AUTO_INCREMENT,
  `id_commande` INT(11) NOT NULL,
  `methode` ENUM('carte_simulee','virement_simule') NOT NULL DEFAULT 'carte_simulee',
  `montant` DECIMAL(10,2) NOT NULL,
  `statut` ENUM('en_attente','valide','echoue') NOT NULL DEFAULT 'en_attente',
  `reference_transaction` VARCHAR(50) NOT NULL,
  `date_paiement` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_paiement`),
  UNIQUE KEY `uq_paiement_reference` (`reference_transaction`),
  KEY `fk_paiement_commande` (`id_commande`),
  CONSTRAINT `fk_paiement_commande` FOREIGN KEY (`id_commande`) REFERENCES `commande` (`id_commande`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 6. Avis clients (avec modération)
-- ---------------------------------------------------------------------
CREATE TABLE `avis` (
  `id_avis` INT(11) NOT NULL AUTO_INCREMENT,
  `id_produit` INT(11) NOT NULL,
  `id_utilisateur` INT(11) NOT NULL,
  `note` TINYINT(1) NOT NULL,
  `commentaire` TEXT DEFAULT NULL,
  `statut_moderation` ENUM('en_attente','approuve','rejete') NOT NULL DEFAULT 'en_attente',
  `date_avis` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_avis`),
  UNIQUE KEY `uq_avis_produit_utilisateur` (`id_produit`, `id_utilisateur`),
  KEY `fk_avis_utilisateur` (`id_utilisateur`),
  CONSTRAINT `fk_avis_produit` FOREIGN KEY (`id_produit`) REFERENCES `produit` (`id_produit`) ON DELETE CASCADE,
  CONSTRAINT `fk_avis_utilisateur` FOREIGN KEY (`id_utilisateur`) REFERENCES `utilisateur` (`id_utilisateur`) ON DELETE CASCADE,
  CONSTRAINT `chk_avis_note` CHECK (`note` BETWEEN 1 AND 5)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 7. Liste de souhaits (wishlist)
-- ---------------------------------------------------------------------
CREATE TABLE `wishlist` (
  `id_utilisateur` INT(11) NOT NULL,
  `id_produit` INT(11) NOT NULL,
  `date_ajout` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_utilisateur`, `id_produit`),
  KEY `fk_wishlist_produit` (`id_produit`),
  CONSTRAINT `fk_wishlist_utilisateur` FOREIGN KEY (`id_utilisateur`) REFERENCES `utilisateur` (`id_utilisateur`) ON DELETE CASCADE,
  CONSTRAINT `fk_wishlist_produit` FOREIGN KEY (`id_produit`) REFERENCES `produit` (`id_produit`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 8. Notifications internes
-- ---------------------------------------------------------------------
CREATE TABLE `notification` (
  `id_notification` INT(11) NOT NULL AUTO_INCREMENT,
  `id_utilisateur` INT(11) NOT NULL,
  `type_notification` VARCHAR(50) NOT NULL COMMENT 'ex. commande_expediee, stock_faible, compte_desactive',
  `message` VARCHAR(255) NOT NULL,
  `lue` TINYINT(1) NOT NULL DEFAULT 0,
  `date_creation` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_notification`),
  KEY `fk_notification_utilisateur` (`id_utilisateur`),
  CONSTRAINT `fk_notification_utilisateur` FOREIGN KEY (`id_utilisateur`) REFERENCES `utilisateur` (`id_utilisateur`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 9. RGPD : consentements horodatés
-- ---------------------------------------------------------------------
CREATE TABLE `consentement_rgpd` (
  `id_consentement` INT(11) NOT NULL AUTO_INCREMENT,
  `id_utilisateur` INT(11) DEFAULT NULL COMMENT 'NULL = consentement cookies anonyme (visiteur non connecté)',
  `identifiant_anonyme` VARCHAR(64) DEFAULT NULL COMMENT 'Cookie technique neutre si non connecté',
  `type_consentement` ENUM('cookies_analytiques','cookies_marketing','newsletter','profilage') NOT NULL,
  `accepte` TINYINT(1) NOT NULL,
  `date_consentement` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `adresse_ip` VARCHAR(45) DEFAULT NULL,
  PRIMARY KEY (`id_consentement`),
  KEY `fk_consentement_utilisateur` (`id_utilisateur`),
  CONSTRAINT `fk_consentement_utilisateur` FOREIGN KEY (`id_utilisateur`) REFERENCES `utilisateur` (`id_utilisateur`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 10. Journalisation (audit trail) des actions sensibles
-- ---------------------------------------------------------------------
CREATE TABLE `log_activite` (
  `id_log` BIGINT(20) NOT NULL AUTO_INCREMENT,
  `id_utilisateur` INT(11) DEFAULT NULL COMMENT 'NULL si action anonyme ou utilisateur supprimé depuis',
  `action` VARCHAR(100) NOT NULL COMMENT 'ex. connexion_echouee, commande_validee, compte_desactive',
  `details` TEXT DEFAULT NULL,
  `adresse_ip` VARCHAR(45) DEFAULT NULL,
  `date_action` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_log`),
  KEY `fk_log_utilisateur` (`id_utilisateur`),
  KEY `idx_log_action_date` (`action`, `date_action`),
  CONSTRAINT `fk_log_utilisateur` FOREIGN KEY (`id_utilisateur`) REFERENCES `utilisateur` (`id_utilisateur`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 11. Newsletter (inscription possible sans compte)
-- ---------------------------------------------------------------------
CREATE TABLE `newsletter` (
  `id_abonnement` INT(11) NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(255) NOT NULL,
  `id_utilisateur` INT(11) DEFAULT NULL,
  `actif` TINYINT(1) NOT NULL DEFAULT 1,
  `date_inscription` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `date_desinscription` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id_abonnement`),
  UNIQUE KEY `uq_newsletter_email` (`email`),
  KEY `fk_newsletter_utilisateur` (`id_utilisateur`),
  CONSTRAINT `fk_newsletter_utilisateur` FOREIGN KEY (`id_utilisateur`) REFERENCES `utilisateur` (`id_utilisateur`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
-- 12. Archivage (commandes anciennes / comptes inactifs)
-- ---------------------------------------------------------------------
-- Tables séparées des tables actives, mêmes colonnes utiles + une
-- colonne de traçabilité ; une procédure (05_archivage.sql) y déplace
-- les lignes concernées et peut les restaurer.
CREATE TABLE `archive_commande` (
  `id_commande` INT(11) NOT NULL,
  `numero_commande` VARCHAR(30) NOT NULL,
  `date_commande` DATETIME NOT NULL,
  `id_utilisateur` INT(11) NOT NULL,
  `id_statut` INT(11) NOT NULL,
  `donnees_commande_json` JSON NOT NULL COMMENT 'Snapshot complet (entête + lignes) au moment de l\'archivage',
  `date_archivage` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id_commande`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE `archive_log` (
  `id_archive_log` BIGINT(20) NOT NULL AUTO_INCREMENT,
  `type_archive` ENUM('commande','compte') NOT NULL,
  `id_reference` INT(11) NOT NULL COMMENT 'id_commande ou id_utilisateur archivé',
  `action` ENUM('archivage','restauration') NOT NULL,
  `date_action` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `id_utilisateur_responsable` INT(11) DEFAULT NULL COMMENT 'Administrateur ayant déclenché l\'action',
  PRIMARY KEY (`id_archive_log`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

COMMIT;
