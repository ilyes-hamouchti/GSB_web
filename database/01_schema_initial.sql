-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Hôte : 127.0.0.1
-- Généré le : jeu. 10 déc. 2026 à 18:39
-- Version du serveur : 10.4.32-MariaDB
-- Version de PHP : 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de données : `gsb_boutique`
--

-- --------------------------------------------------------

--
-- Structure de la table `categorie`
--

CREATE TABLE `categorie` (
  `id_categorie` int(11) NOT NULL,
  `libelle_categorie` varchar(100) NOT NULL,
  `description_categorie` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `categorie`
--

INSERT INTO `categorie` (`id_categorie`, `libelle_categorie`, `description_categorie`) VALUES
(1, 'Matériel de diagnostic', 'Appareils de mesure et de diagnostic destinés aux professionnels de santé.'),
(2, 'Consommables médicaux', 'Produits à usage unique : gants, masques, compresses, pansements.'),
(3, 'Hygiène et désinfection', 'Produits destinés à l\'hygiène des mains et à la désinfection.'),
(4, 'Équipement de cabinet', 'Matériel destiné à l\'équipement des cabinets médicaux.');

-- --------------------------------------------------------

--
-- Structure de la table `commande`
--

CREATE TABLE `commande` (
  `id_commande` int(11) NOT NULL,
  `numero_commande` varchar(30) NOT NULL,
  `date_commande` datetime NOT NULL DEFAULT current_timestamp(),
  `livraison_etablissement` varchar(150) DEFAULT NULL,
  `livraison_adresse` varchar(255) DEFAULT NULL,
  `livraison_code_postal` varchar(5) DEFAULT NULL,
  `livraison_ville` varchar(100) DEFAULT NULL,
  `id_utilisateur` int(11) NOT NULL,
  `id_statut` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structure de la table `conserver`
--

CREATE TABLE `conserver` (
  `id_commande` int(11) NOT NULL,
  `id_produit` int(11) NOT NULL,
  `quantite` int(11) NOT NULL,
  `prix_ht_unitaire_fige` decimal(10,2) NOT NULL,
  `taux_tva_applique_fige` decimal(5,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structure de la table `fournisseur`
--

CREATE TABLE `fournisseur` (
  `id_fournisseur` int(11) NOT NULL,
  `raison_sociale` varchar(150) NOT NULL,
  `email_contact` varchar(255) DEFAULT NULL,
  `actif` tinyint(1) NOT NULL DEFAULT 1,
  `id_utilisateur` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `fournisseur`
--

INSERT INTO `fournisseur` (`id_fournisseur`, `raison_sociale`, `email_contact`, `actif`, `id_utilisateur`) VALUES
(1, 'MediTech France', 'contact@meditech-france.example', 1, NULL),
(2, 'SoinsPro Distribution', 'commercial@soinspro.example', 1, NULL),
(3, 'HygiPharma', 'ventes@hygipharma.example', 1, NULL);

-- --------------------------------------------------------

--
-- Structure de la table `produit`
--

CREATE TABLE `produit` (
  `id_produit` int(11) NOT NULL,
  `nom_produit` varchar(150) NOT NULL,
  `description_produit` text DEFAULT NULL,
  `image_produit` varchar(255) DEFAULT NULL,
  `prix_ht` decimal(10,2) NOT NULL,
  `taux_tva` decimal(5,2) NOT NULL,
  `actif` tinyint(1) NOT NULL DEFAULT 1,
  `date_ajout` datetime NOT NULL DEFAULT current_timestamp(),
  `statut` varchar(50) DEFAULT NULL,
  `id_categorie` int(11) NOT NULL,
  `id_fournisseur` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `produit`
--

INSERT INTO `produit` (`id_produit`, `nom_produit`, `description_produit`, `image_produit`, `prix_ht`, `taux_tva`, `actif`, `date_ajout`, `statut`, `id_categorie`, `id_fournisseur`) VALUES
(1, 'Tensiomètre électronique', 'Tensiomètre automatique destiné à la mesure de la pression artérielle.', '/favicon.svg', 41.58, 20.00, 1, '2026-11-30 14:58:26', 'Disponible', 1, 1),
(2, 'Stéthoscope professionnel', 'Stéthoscope léger destiné aux professionnels de santé.', '/favicon.svg', 66.58, 20.00, 1, '2026-11-30 14:58:26', 'Disponible', 1, 1),
(3, 'Thermomètre numérique', 'Thermomètre électronique permettant une prise de température rapide.', '/favicon.svg', 12.42, 20.00, 1, '2026-11-30 14:58:26', 'Disponible', 1, 1),
(4, 'Oxymètre de pouls', 'Appareil compact permettant de mesurer la saturation en oxygène.', '/favicon.svg', 29.08, 20.00, 1, '2026-11-30 14:58:26', 'Disponible', 1, 1),
(5, 'Gants nitrile', 'Boîte de 100 gants nitrile non poudrés à usage médical.', '/favicon.svg', 9.58, 20.00, 1, '2026-11-30 14:58:26', 'Disponible', 2, 2),
(6, 'Masques chirurgicaux', 'Boîte de 50 masques chirurgicaux à usage professionnel.', '/favicon.svg', 8.25, 20.00, 1, '2026-11-30 14:58:26', 'Disponible', 2, 2),
(7, 'Gel hydroalcoolique', 'Flacon de gel hydroalcoolique de 500 ml.', '/favicon.svg', 5.42, 20.00, 1, '2026-11-30 14:58:26', 'Disponible', 3, 3),
(8, 'Pansements stériles', 'Boîte de pansements stériles de différentes tailles.', '/favicon.svg', 8.44, 5.50, 1, '2026-11-30 14:58:26', 'Disponible', 2, 2),
(9, 'Compresses stériles', 'Paquet de compresses stériles adaptées aux soins courants.', '/favicon.svg', 7.01, 5.50, 1, '2026-11-30 14:58:26', 'Disponible', 2, 2),
(10, 'Balance médicale', 'Balance électronique destinée aux cabinets médicaux.', '/favicon.svg', 74.92, 20.00, 1, '2026-11-30 14:58:26', 'Disponible', 4, 1);

-- --------------------------------------------------------

--
-- Structure de la table `profession`
--

CREATE TABLE `profession` (
  `id_profession` int(11) NOT NULL,
  `libelle_profession` varchar(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `profession`
--

INSERT INTO `profession` (`id_profession`, `libelle_profession`) VALUES
(1, 'Médecin généraliste'),
(2, 'Pharmacien'),
(3, 'Infirmier'),
(4, 'Kinésithérapeute'),
(5, 'Chirurgien-dentiste');

-- --------------------------------------------------------

--
-- Structure de la table `role`
--

CREATE TABLE `role` (
  `id_role` int(11) NOT NULL,
  `libelle_role` varchar(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `role`
--

INSERT INTO `role` (`id_role`, `libelle_role`) VALUES
(1, 'Client'),
(2, 'Administrateur'),
(3, 'Fournisseur');

-- --------------------------------------------------------

--
-- Structure de la table `statut_commande`
--

CREATE TABLE `statut_commande` (
  `id_statut` int(11) NOT NULL,
  `libelle_statut` varchar(50) NOT NULL,
  `ordre_affichage` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `statut_commande`
--

INSERT INTO `statut_commande` (`id_statut`, `libelle_statut`, `ordre_affichage`) VALUES
(1, 'En attente', 1),
(2, 'Validée', 2),
(3, 'En préparation', 3),
(4, 'Expédiée', 4),
(5, 'Livrée', 5),
(6, 'Annulée', 6);

-- --------------------------------------------------------

--
-- Structure de la table `utilisateur`
--

CREATE TABLE `utilisateur` (
  `id_utilisateur` int(11) NOT NULL,
  `email` varchar(255) NOT NULL,
  `mot_de_passe_hache` varchar(255) NOT NULL,
  `nom` varchar(100) DEFAULT NULL,
  `prenom` varchar(100) DEFAULT NULL,
  `doit_changer_mdp` tinyint(1) NOT NULL DEFAULT 0,
  `actif` tinyint(1) NOT NULL DEFAULT 1,
  `date_creation` datetime NOT NULL DEFAULT current_timestamp(),
  `id_role` int(11) NOT NULL,
  `id_profession` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Index pour les tables déchargées
--

--
-- Index pour la table `categorie`
--
ALTER TABLE `categorie`
  ADD PRIMARY KEY (`id_categorie`);

--
-- Index pour la table `commande`
--
ALTER TABLE `commande`
  ADD PRIMARY KEY (`id_commande`),
  ADD UNIQUE KEY `numero_commande` (`numero_commande`),
  ADD KEY `fk_commande_utilisateur` (`id_utilisateur`),
  ADD KEY `fk_commande_statut` (`id_statut`);

--
-- Index pour la table `conserver`
--
ALTER TABLE `conserver`
  ADD PRIMARY KEY (`id_commande`,`id_produit`),
  ADD KEY `fk_conserver_produit` (`id_produit`);

--
-- Index pour la table `fournisseur`
--
ALTER TABLE `fournisseur`
  ADD PRIMARY KEY (`id_fournisseur`),
  ADD UNIQUE KEY `id_utilisateur` (`id_utilisateur`);

--
-- Index pour la table `produit`
--
ALTER TABLE `produit`
  ADD PRIMARY KEY (`id_produit`),
  ADD KEY `fk_produit_categorie` (`id_categorie`),
  ADD KEY `fk_produit_fournisseur` (`id_fournisseur`);

--
-- Index pour la table `profession`
--
ALTER TABLE `profession`
  ADD PRIMARY KEY (`id_profession`);

--
-- Index pour la table `role`
--
ALTER TABLE `role`
  ADD PRIMARY KEY (`id_role`);

--
-- Index pour la table `statut_commande`
--
ALTER TABLE `statut_commande`
  ADD PRIMARY KEY (`id_statut`);

--
-- Index pour la table `utilisateur`
--
ALTER TABLE `utilisateur`
  ADD PRIMARY KEY (`id_utilisateur`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `fk_utilisateur_role` (`id_role`),
  ADD KEY `fk_utilisateur_profession` (`id_profession`);

--
-- AUTO_INCREMENT pour les tables déchargées
--

--
-- AUTO_INCREMENT pour la table `categorie`
--
ALTER TABLE `categorie`
  MODIFY `id_categorie` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT pour la table `commande`
--
ALTER TABLE `commande`
  MODIFY `id_commande` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT pour la table `fournisseur`
--
ALTER TABLE `fournisseur`
  MODIFY `id_fournisseur` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT pour la table `produit`
--
ALTER TABLE `produit`
  MODIFY `id_produit` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT pour la table `profession`
--
ALTER TABLE `profession`
  MODIFY `id_profession` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT pour la table `role`
--
ALTER TABLE `role`
  MODIFY `id_role` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT pour la table `statut_commande`
--
ALTER TABLE `statut_commande`
  MODIFY `id_statut` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT pour la table `utilisateur`
--
ALTER TABLE `utilisateur`
  MODIFY `id_utilisateur` int(11) NOT NULL AUTO_INCREMENT;

--
-- Contraintes pour les tables déchargées
--

--
-- Contraintes pour la table `commande`
--
ALTER TABLE `commande`
  ADD CONSTRAINT `fk_commande_statut` FOREIGN KEY (`id_statut`) REFERENCES `statut_commande` (`id_statut`),
  ADD CONSTRAINT `fk_commande_utilisateur` FOREIGN KEY (`id_utilisateur`) REFERENCES `utilisateur` (`id_utilisateur`);

--
-- Contraintes pour la table `conserver`
--
ALTER TABLE `conserver`
  ADD CONSTRAINT `fk_conserver_commande` FOREIGN KEY (`id_commande`) REFERENCES `commande` (`id_commande`),
  ADD CONSTRAINT `fk_conserver_produit` FOREIGN KEY (`id_produit`) REFERENCES `produit` (`id_produit`);

--
-- Contraintes pour la table `fournisseur`
--
ALTER TABLE `fournisseur`
  ADD CONSTRAINT `fk_fournisseur_utilisateur` FOREIGN KEY (`id_utilisateur`) REFERENCES `utilisateur` (`id_utilisateur`);

--
-- Contraintes pour la table `produit`
--
ALTER TABLE `produit`
  ADD CONSTRAINT `fk_produit_categorie` FOREIGN KEY (`id_categorie`) REFERENCES `categorie` (`id_categorie`),
  ADD CONSTRAINT `fk_produit_fournisseur` FOREIGN KEY (`id_fournisseur`) REFERENCES `fournisseur` (`id_fournisseur`);

--
-- Contraintes pour la table `utilisateur`
--
ALTER TABLE `utilisateur`
  ADD CONSTRAINT `fk_utilisateur_profession` FOREIGN KEY (`id_profession`) REFERENCES `profession` (`id_profession`),
  ADD CONSTRAINT `fk_utilisateur_role` FOREIGN KEY (`id_role`) REFERENCES `role` (`id_role`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
