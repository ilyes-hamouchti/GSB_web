// Seed des comptes utilisateurs et de quelques données liées (adresse,
// wishlist, avis) pour la démo.
//
// Les mots de passe ne sont JAMAIS écrits en clair ni en hash figé dans
// un fichier versionné : ce script les lit depuis des variables
// d'environnement (.env, non commité) et les hache avec bcrypt au
// moment de l'exécution. Relancer ce script est sans danger
// (upsert sur l'email, qui est une clé unique).
//
// Utilisation :
//   cd database
//   cp .env.example .env   # puis éditer .env avec de vraies valeurs
//   npm install
//   npm run seed

import 'dotenv/config';
import bcrypt from 'bcrypt';
import mysql from 'mysql2/promise';

const BCRYPT_ROUNDS = 12;

const ROLE_CLIENT = 1;
const ROLE_ADMINISTRATEUR = 2;

async function upsertUtilisateur(connection, { email, motDePasseClair, nom, prenom, idRole, idProfession = null }) {
  if (!email || !motDePasseClair) {
    console.log(`→ Ignoré (email ou mot de passe manquant) : ${email ?? '(email vide)'}`);
    return null;
  }

  const motDePasseHache = await bcrypt.hash(motDePasseClair, BCRYPT_ROUNDS);

  const [result] = await connection.execute(
    `INSERT INTO utilisateur (email, mot_de_passe_hache, nom, prenom, id_role, id_profession, actif)
     VALUES (?, ?, ?, ?, ?, ?, 1)
     ON DUPLICATE KEY UPDATE
       mot_de_passe_hache = VALUES(mot_de_passe_hache),
       nom = VALUES(nom),
       prenom = VALUES(prenom),
       id_role = VALUES(id_role),
       id_profession = VALUES(id_profession)`,
    [email, motDePasseHache, nom, prenom, idRole, idProfession],
  );

  const [rows] = await connection.execute('SELECT id_utilisateur FROM utilisateur WHERE email = ?', [email]);
  const idUtilisateur = rows[0]?.id_utilisateur;
  console.log(`→ Compte prêt : ${email} (id_utilisateur=${idUtilisateur}, affectedRows=${result.affectedRows})`);
  return idUtilisateur;
}

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST ?? '127.0.0.1',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'gsb_boutique',
  });

  try {
    console.log('Seed des comptes utilisateurs...');

    const idAdmin = await upsertUtilisateur(connection, {
      email: process.env.ADMIN_EMAIL,
      motDePasseClair: process.env.ADMIN_PASSWORD,
      nom: 'Berthier',
      prenom: 'Agnès',
      idRole: ROLE_ADMINISTRATEUR,
    });

    const idClient = await upsertUtilisateur(connection, {
      email: process.env.DEMO_CLIENT_EMAIL,
      motDePasseClair: process.env.DEMO_CLIENT_PASSWORD,
      nom: 'Rivot',
      prenom: 'Camille',
      idRole: ROLE_CLIENT,
      idProfession: 1, // Médecin généraliste
    });

    if (idClient) {
      console.log('Seed des données liées au compte client de démo...');

      await connection.execute(
        `INSERT IGNORE INTO adresse (id_utilisateur, type_adresse, libelle, etablissement, adresse_ligne, code_postal, ville, pays, est_defaut)
         VALUES (?, 'livraison', 'Cabinet', ?, '14 rue des Lilas', '75011', 'Paris', 'France', 1)`,
        [idClient, 'Cabinet Dr. Camille Rivot'],
      );

      await connection.execute(
        'INSERT IGNORE INTO wishlist (id_utilisateur, id_produit) VALUES (?, 1), (?, 4)',
        [idClient, idClient],
      );

      await connection.execute(
        `INSERT IGNORE INTO avis (id_produit, id_utilisateur, note, commentaire, statut_moderation)
         VALUES (2, ?, 5, 'Très fiable, livraison rapide.', 'approuve')`,
        [idClient],
      );
    }

    console.log('Seed terminé.');
  } finally {
    await connection.end();
  }
}

main().catch((error) => {
  console.error('Échec du seed :', error.message);
  process.exitCode = 1;
});
