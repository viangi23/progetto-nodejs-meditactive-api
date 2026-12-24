import { z } from 'zod';

/**
 * Limiti e messaggi delle regole di validazione, usati SIA dagli schemi Zod (all'ingresso)
 * SIA dai modelli Mongoose (ultima difesa): scritti una volta, non possono diventare diversi.
 */
export const LIMITS = {
  emailLength: 254, // lunghezza massima di un indirizzo email
  nameLength: 80, // nome e cognome
  goalsPerInterval: 50,
};

/** La stessa espressione che usa `z.email()`. */
export const EMAIL_PATTERN = z.regexes.email;

export const MESSAGES = {
  emailInvalid: "L'email non è valida",
  emailTooLong: `L'email può avere al massimo ${LIMITS.emailLength} caratteri`,
  nameRequired: 'Il nome è obbligatorio',
  nameTooLong: `Il nome può avere al massimo ${LIMITS.nameLength} caratteri`,
  surnameRequired: 'Il cognome è obbligatorio',
  surnameTooLong: `Il cognome può avere al massimo ${LIMITS.nameLength} caratteri`,
  tooManyGoals: `Un intervallo può avere al massimo ${LIMITS.goalsPerInterval} obiettivi`,
  endBeforeStart: 'La data di fine non può precedere la data di inizio',
};
