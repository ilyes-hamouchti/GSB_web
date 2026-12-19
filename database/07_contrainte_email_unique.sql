-- =====================================================================
-- GSB E-Boutique — Correctif : unicité de l'email utilisateur
-- =====================================================================
-- Trouvé lors de la relecture de sécurité du 19/12/2026 : le schéma
-- d'origine (01_schema_initial.sql, fourni dans le brief) ne déclare
-- aucune contrainte d'unicité sur `utilisateur.email`. Conséquences
-- concrètes, vérifiées :
--   1. `database/seed.js` utilise `ON DUPLICATE KEY UPDATE` en
--      commentant "upsert sur l'email, qui est une clé unique" — or
--      sans cette contrainte, MySQL ne déclenche JAMAIS la branche
--      UPDATE sur un conflit d'email : relancer le seed CRÉE un
--      second compte admin à chaque exécution au lieu de le mettre
--      à jour.
--   2. `comptes.controller.js` (création de compte par un admin)
--      vérifie l'unicité par un SELECT puis un INSERT séparés : sans
--      contrainte en base, deux requêtes concurrentes peuvent toutes
--      les deux passer le SELECT et créer deux comptes avec le même
--      email (race condition).
--   3. `auth.controller.js` (connexion) fait `WHERE email = ?` et ne
--      garde que la première ligne : avec des emails dupliqués, la
--      connexion pourrait se faire sur le mauvais compte.
--
-- Avant d'ajouter la contrainte, on nettoie les doublons déjà créés
-- pendant les tests (on garde le compte le plus ancien par email, et
-- on ne touche jamais à un compte qui a déjà une commande : dans ce
-- cas très improbable, un nettoyage manuel est nécessaire pour ne pas
-- violer la contrainte de clé étrangère `fk_commande_utilisateur`).
-- =====================================================================

DELETE u1 FROM utilisateur u1
INNER JOIN utilisateur u2
  ON u1.email = u2.email AND u1.id_utilisateur > u2.id_utilisateur
WHERE NOT EXISTS (SELECT 1 FROM commande c WHERE c.id_utilisateur = u1.id_utilisateur);

ALTER TABLE `utilisateur`
  ADD UNIQUE KEY `uq_utilisateur_email` (`email`);
