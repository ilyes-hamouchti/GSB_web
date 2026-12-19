-- =====================================================================
-- GSB E-Boutique — Colonnes nécessaires à l'authentification sécurisée
-- =====================================================================
-- Blocage de compte après 5 échecs (avec déblocage temporisé),
-- réinitialisation de mot de passe, traçage de la dernière connexion.
-- =====================================================================

ALTER TABLE `utilisateur`
  ADD COLUMN `tentatives_echouees` TINYINT(3) NOT NULL DEFAULT 0 AFTER `doit_changer_mdp`,
  ADD COLUMN `verrouille_jusqu_a` DATETIME DEFAULT NULL AFTER `tentatives_echouees`,
  ADD COLUMN `token_reset_mdp` VARCHAR(255) DEFAULT NULL AFTER `verrouille_jusqu_a`,
  ADD COLUMN `token_reset_expiration` DATETIME DEFAULT NULL AFTER `token_reset_mdp`,
  ADD COLUMN `derniere_connexion` DATETIME DEFAULT NULL AFTER `token_reset_expiration`;
