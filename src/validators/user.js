import { z } from 'zod';
import { EMAIL_PATTERN, LIMITS, MESSAGES } from '../constants.js';
import { pagination } from './common.js';

// Prima si ripulisce (spazi e maiuscole), poi si valida il formato dell'email.
const email = z.string().trim().toLowerCase().pipe(
  z.email({ pattern: EMAIL_PATTERN, error: MESSAGES.emailInvalid }).max(LIMITS.emailLength, MESSAGES.emailTooLong),
);
const name = z.string().trim().min(1, MESSAGES.nameRequired).max(LIMITS.nameLength, MESSAGES.nameTooLong);
const surname = z.string().trim().min(1, MESSAGES.surnameRequired).max(LIMITS.nameLength, MESSAGES.surnameTooLong);

// strictObject: i campi sconosciuti vengono rifiutati invece di essere ignorati in silenzio.
export const createUserBody = z.strictObject({ email, name, surname });
export const replaceUserBody = createUserBody; // PUT sostituisce tutti i campi
export const patchUserBody = z
  .strictObject({ email: email.optional(), name: name.optional(), surname: surname.optional() })
  .refine((body) => Object.keys(body).length > 0, 'Indica almeno un campo da modificare');

export const listUsersQuery = z.strictObject({ ...pagination });
