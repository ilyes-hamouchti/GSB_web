-- =====================================================================
-- GSB E-Boutique — Triggers de gestion de stock
-- =====================================================================
-- Deux triggers sur `conserver` (lignes de commande) :
--   1. BEFORE INSERT : refuse la ligne si le stock est insuffisant
--      (SIGNAL SQLSTATE '45000' -> la transaction applicative échoue
--      proprement, le backend peut renvoyer une erreur 409 au client).
--   2. AFTER INSERT  : décrémente le stock du produit concerné.
--
-- Le backend doit malgré tout ouvrir une VRAIE transaction (BEGIN /
-- COMMIT / ROLLBACK) autour de la création d'une commande + ses lignes,
-- pour que l'ensemble soit atomique si plusieurs produits sont commandés
-- en une fois (cf. séance "panier et commandes : transaction et trigger
-- de stock" du programme officiel).
-- =====================================================================

DELIMITER $$

DROP TRIGGER IF EXISTS `trg_conserver_verifier_stock`$$
CREATE TRIGGER `trg_conserver_verifier_stock`
BEFORE INSERT ON `conserver`
FOR EACH ROW
BEGIN
  DECLARE stock_disponible INT;

  SELECT `quantite_stock` INTO stock_disponible
  FROM `produit`
  WHERE `id_produit` = NEW.`id_produit`
  FOR UPDATE;

  IF stock_disponible IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Produit introuvable pour la mise à jour du stock.';
  ELSEIF stock_disponible < NEW.`quantite` THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Stock insuffisant pour ce produit.';
  END IF;
END$$

DROP TRIGGER IF EXISTS `trg_conserver_decrementer_stock`$$
CREATE TRIGGER `trg_conserver_decrementer_stock`
AFTER INSERT ON `conserver`
FOR EACH ROW
BEGIN
  UPDATE `produit`
  SET `quantite_stock` = `quantite_stock` - NEW.`quantite`
  WHERE `id_produit` = NEW.`id_produit`;
END$$

-- Si une commande est annulée, on recrédite le stock des lignes
-- correspondantes (traçé ensuite dans log_activite côté applicatif).
DROP TRIGGER IF EXISTS `trg_commande_annulation_recredit_stock`$$
CREATE TRIGGER `trg_commande_annulation_recredit_stock`
AFTER UPDATE ON `commande`
FOR EACH ROW
BEGIN
  -- id_statut correspondant à "Annulée" dans statut_commande (seed : 6)
  IF NEW.`id_statut` = 6 AND OLD.`id_statut` <> 6 THEN
    UPDATE `produit` p
    INNER JOIN `conserver` c ON c.`id_produit` = p.`id_produit`
    SET p.`quantite_stock` = p.`quantite_stock` + c.`quantite`
    WHERE c.`id_commande` = NEW.`id_commande`;
  END IF;
END$$

DELIMITER ;
