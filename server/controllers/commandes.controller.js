import pool, { executerEnTransaction } from '../db.js';
import AppError from '../utils/AppError.js';

function genererNumeroCommande() {
  const annee = new Date().getFullYear();
  const suffixe = Math.floor(100000 + Math.random() * 900000);
  return `CMD-${annee}-${suffixe}`;
}

// Crée une commande à partir du panier persistant de l'utilisateur.
// Toute l'opération (entête + lignes) est atomique : si une ligne
// échoue (stock insuffisant -> le trigger SQL lève une erreur), TOUT
// est annulé (ROLLBACK), aucune commande partielle n'est créée.
export async function creerCommande(req, res, next) {
  try {
    const idUtilisateur = req.utilisateur.id_utilisateur;
    const { id_adresse: idAdresse, code_promo: codePromo } = req.body;

    const resultat = await executerEnTransaction(async (connexion) => {
      const [panierLignes] = await connexion.execute(
        `SELECT pl.id_produit, pl.quantite, p.prix_ht, p.taux_tva, p.quantite_stock, p.nom_produit
         FROM panier_ligne pl
         JOIN panier pa ON pa.id_panier = pl.id_panier
         JOIN produit p ON p.id_produit = pl.id_produit
         WHERE pa.id_utilisateur = ?
         FOR UPDATE`,
        [idUtilisateur],
      );

      if (panierLignes.length === 0) {
        throw new AppError('Le panier est vide.', 400, 'PANIER_VIDE');
      }

      const [adresseLignes] = idAdresse
        ? await connexion.execute('SELECT * FROM adresse WHERE id_adresse = ? AND id_utilisateur = ?', [idAdresse, idUtilisateur])
        : [[]];
      const adresse = adresseLignes[0];

      let remise = 0;
      let idCodePromoValide = null;
      if (codePromo) {
        const [codes] = await connexion.execute(
          `SELECT * FROM code_promo
           WHERE code = ? AND actif = 1 AND CURDATE() BETWEEN date_debut AND date_fin
             AND (usage_max IS NULL OR usage_actuel < usage_max)`,
          [codePromo],
        );
        if (!codes[0]) throw new AppError('Code promo invalide ou expiré.', 400, 'CODE_PROMO_INVALIDE');

        const sousTotal = panierLignes.reduce((total, ligne) => total + ligne.prix_ht * ligne.quantite, 0);
        remise = codes[0].type_reduction === 'pourcentage'
          ? (sousTotal * Number(codes[0].valeur)) / 100
          : Number(codes[0].valeur);
        idCodePromoValide = codes[0].id_code_promo;

        await connexion.execute('UPDATE code_promo SET usage_actuel = usage_actuel + 1 WHERE id_code_promo = ?', [idCodePromoValide]);
      }

      const [resultatCommande] = await connexion.execute(
        `INSERT INTO commande
           (numero_commande, id_utilisateur, id_statut, id_code_promo, montant_remise,
            livraison_etablissement, livraison_adresse, livraison_code_postal, livraison_ville)
         VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?)`,
        [
          genererNumeroCommande(),
          idUtilisateur,
          idCodePromoValide,
          remise.toFixed(2),
          adresse?.etablissement ?? null,
          adresse?.adresse_ligne ?? null,
          adresse?.code_postal ?? null,
          adresse?.ville ?? null,
        ],
      );
      const idCommande = resultatCommande.insertId;

      // Chaque insertion déclenche trg_conserver_verifier_stock (refuse
      // si stock insuffisant) puis trg_conserver_decrementer_stock.
      for (const ligne of panierLignes) {
        await connexion.execute(
          `INSERT INTO conserver (id_commande, id_produit, quantite, prix_ht_unitaire_fige, taux_tva_applique_fige)
           VALUES (?, ?, ?, ?, ?)`,
          [idCommande, ligne.id_produit, ligne.quantite, ligne.prix_ht, ligne.taux_tva],
        );
      }

      await connexion.execute(
        'DELETE pl FROM panier_ligne pl JOIN panier pa ON pa.id_panier = pl.id_panier WHERE pa.id_utilisateur = ?',
        [idUtilisateur],
      );

      await connexion.execute(
        'INSERT INTO log_activite (id_utilisateur, action, details, adresse_ip) VALUES (?, ?, ?, ?)',
        [idUtilisateur, 'commande_creee', `commande #${idCommande}`, req.ip],
      );

      return { id_commande: idCommande };
    });

    res.status(201).json(resultat);
  } catch (error) {
    // Stock insuffisant (SIGNAL levé par le trigger) -> 409 explicite.
    if (error?.sqlState === '45000') {
      return next(new AppError(error.sqlMessage ?? 'Stock insuffisant.', 409, 'STOCK_INSUFFISANT'));
    }
    next(error);
  }
}

export async function listerMesCommandes(req, res, next) {
  try {
    const [lignes] = await pool.execute(
      `SELECT co.id_commande, co.numero_commande, co.date_commande, co.montant_remise, s.libelle_statut,
              SUM(c.quantite) AS nombre_articles,
              SUM(c.quantite * c.prix_ht_unitaire_fige * (1 + c.taux_tva_applique_fige / 100)) AS total_ttc
       FROM commande co
       JOIN statut_commande s ON s.id_statut = co.id_statut
       JOIN conserver c ON c.id_commande = co.id_commande
       WHERE co.id_utilisateur = ?
       GROUP BY co.id_commande
       ORDER BY co.date_commande DESC`,
      [req.utilisateur.id_utilisateur],
    );
    res.json(lignes);
  } catch (error) {
    next(error);
  }
}

export async function obtenirCommande(req, res, next) {
  try {
    const estAdmin = Number(req.utilisateur.id_role) === 2;
    const [commandes] = await pool.execute(
      `SELECT co.*, s.libelle_statut FROM commande co
       JOIN statut_commande s ON s.id_statut = co.id_statut
       WHERE co.id_commande = ? ${estAdmin ? '' : 'AND co.id_utilisateur = ?'}`,
      estAdmin ? [req.params.id] : [req.params.id, req.utilisateur.id_utilisateur],
    );
    if (!commandes[0]) throw new AppError('Commande introuvable.', 404, 'NON_TROUVE');

    const [lignes] = await pool.execute(
      `SELECT c.id_produit, c.quantite, c.prix_ht_unitaire_fige, c.taux_tva_applique_fige, p.nom_produit
       FROM conserver c JOIN produit p ON p.id_produit = c.id_produit
       WHERE c.id_commande = ?`,
      [req.params.id],
    );

    res.json({ ...commandes[0], lignes });
  } catch (error) {
    next(error);
  }
}

export async function listerToutesLesCommandes(req, res, next) {
  try {
    const conditions = [];
    const parametres = [];
    if (req.query.id_statut) {
      conditions.push('co.id_statut = ?');
      parametres.push(req.query.id_statut);
    }
    if (req.query.recherche) {
      conditions.push('(co.numero_commande LIKE ? OR u.nom LIKE ? OR u.prenom LIKE ?)');
      const motif = `%${req.query.recherche}%`;
      parametres.push(motif, motif, motif);
    }
    const clauseOu = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [lignes] = await pool.query(
      `SELECT co.id_commande, co.numero_commande, co.date_commande, u.nom, u.prenom, s.libelle_statut,
              SUM(c.quantite * c.prix_ht_unitaire_fige * (1 + c.taux_tva_applique_fige / 100)) AS total_ttc
       FROM commande co
       JOIN utilisateur u ON u.id_utilisateur = co.id_utilisateur
       JOIN statut_commande s ON s.id_statut = co.id_statut
       JOIN conserver c ON c.id_commande = co.id_commande
       ${clauseOu}
       GROUP BY co.id_commande
       ORDER BY co.date_commande DESC`,
      parametres,
    );
    res.json(lignes);
  } catch (error) {
    next(error);
  }
}

export async function modifierStatutCommande(req, res, next) {
  try {
    const { id_statut: idStatut } = req.body;
    const [resultat] = await pool.execute('UPDATE commande SET id_statut = ? WHERE id_commande = ?', [idStatut, req.params.id]);
    if (resultat.affectedRows === 0) throw new AppError('Commande introuvable.', 404, 'NON_TROUVE');

    // Le trigger trg_commande_annulation_recredit_stock recrédite
    // automatiquement le stock si le nouveau statut est "Annulée".
    await pool.execute(
      'INSERT INTO log_activite (id_utilisateur, action, details, adresse_ip) VALUES (?, ?, ?, ?)',
      [req.utilisateur.id_utilisateur, 'commande_statut_modifie', `commande #${req.params.id} -> statut ${idStatut}`, req.ip],
    );

    res.status(204).send();
  } catch (error) {
    next(error);
  }
}
