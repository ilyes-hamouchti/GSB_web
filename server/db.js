// Pool de connexions MySQL (mysql2/promise). Toutes les requêtes du
// projet passent par des requêtes préparées (paramètres `?`) : jamais
// de concaténation de chaînes dans du SQL, pour éviter les injections.
import mysql from 'mysql2/promise';

const pool = mysql.createPool({
  host: process.env.DB_HOST ?? '127.0.0.1',
  port: Number(process.env.DB_PORT ?? 3306),
  user: process.env.DB_USER ?? 'root',
  password: process.env.DB_PASSWORD ?? '',
  database: process.env.DB_NAME ?? 'gsb_boutique',
  waitForConnections: true,
  connectionLimit: 10,
  maxIdle: 10,
  idleTimeout: 60000,
  dateStrings: false,
});

/**
 * Exécute `travail` dans une transaction : COMMIT si tout se passe
 * bien, ROLLBACK automatique en cas d'erreur (y compris une erreur
 * levée par un trigger SQL, ex. stock insuffisant).
 *
 * @param {(connection: import('mysql2/promise').PoolConnection) => Promise<T>} travail
 * @returns {Promise<T>}
 * @template T
 */
export async function executerEnTransaction(travail) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const resultat = await travail(connection);
    await connection.commit();
    return resultat;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export default pool;
