// Logger centralisé (winston). Règle impérative : ne jamais logger de
// mot de passe, de token, ou de donnée personnelle sensible en clair.
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json(),
  ),
  defaultMeta: { service: 'gsb-api' },
  transports: [new winston.transports.Console()],
});

export default logger;
