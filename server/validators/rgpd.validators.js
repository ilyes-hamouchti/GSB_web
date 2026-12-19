import { body } from 'express-validator';

export const reglesConsentement = [
  body('type_consentement').isIn(['cookies_analytiques', 'cookies_marketing', 'newsletter', 'profilage']),
  body('accepte').isBoolean(),
  body('identifiant_anonyme').optional({ nullable: true }).isString().isLength({ max: 64 }),
];
