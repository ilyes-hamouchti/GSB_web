import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';

import { limiteurGlobal } from './middleware/rateLimiters.js';
import errorHandler from './middleware/errorHandler.js';
import logger from './utils/logger.js';

import authRoutes from './routes/auth.routes.js';
import comptesRoutes from './routes/comptes.routes.js';
import produitsRoutes from './routes/produits.routes.js';
import panierRoutes from './routes/panier.routes.js';
import commandesRoutes from './routes/commandes.routes.js';
import rgpdRoutes from './routes/rgpd.routes.js';
import adressesRoutes from './routes/adresses.routes.js';

const app = express();

// Nécessaire derrière un reverse proxy (Nginx sur le VPS visé par le
// programme officiel) pour que req.ip reflète le vrai client, pas le proxy.
app.set('trust proxy', 1);

const originsAutorisees = (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
  .split(',')
  .map((origine) => origine.trim());

app.use(helmet());
app.use(
  cors({
    origin(origine, callback) {
      // Les requêtes sans en-tête Origin (ex. depuis Postman, ou le
      // client lourd Java) sont autorisées ; le navigateur, lui,
      // impose toujours l'en-tête Origin et sera donc bien filtré.
      if (!origine || originsAutorisees.includes(origine)) return callback(null, true);
      callback(new Error('Origine non autorisée par la politique CORS.'));
    },
    credentials: true,
  }),
);
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(limiteurGlobal);

app.get('/api/sante', (req, res) => res.json({ statut: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/admin/comptes', comptesRoutes);
app.use('/api/produits', produitsRoutes);
app.use('/api/panier', panierRoutes);
app.use('/api/commandes', commandesRoutes);
app.use('/api/rgpd', rgpdRoutes);
app.use('/api/adresses', adressesRoutes);

app.use((req, res) => {
  res.status(404).json({ erreur: 'Route introuvable.', code: 'NON_TROUVE' });
});

// Toujours en dernier : capte toute erreur transmise par `next(error)`.
app.use(errorHandler);

const port = process.env.PORT ?? 4000;
app.listen(port, () => {
  logger.info(`API GSB démarrée sur le port ${port}`);
});

export default app;
