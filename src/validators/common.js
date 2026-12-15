import { z } from 'zod';

/** Identificatore MongoDB: 24 caratteri esadecimali. Una stringa, mai un oggetto (blocca la NoSQL injection). */
export const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'Identificatore non valido');

/**
 * Data in formato ISO 8601 ("2026-10-07" oppure "2026-10-07T08:30:00Z").
 * Controlla anche che il giorno esista: `new Date('2026-02-31')` non fallirebbe, ma slitterebbe a marzo.
 */
const isoDateText = z
  .string()
  .refine((text) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/.exec(text);
    if (!match || Number.isNaN(Date.parse(text))) return false;
    const [, year, month, day] = match.map(Number);
    const check = new Date(Date.UTC(year, month - 1, day));
    return check.getUTCMonth() === month - 1 && check.getUTCDate() === day;
  }, 'Data non valida: usa il formato ISO 8601, ad esempio 2026-10-07');

export const isoDate = isoDateText.transform((text) => new Date(text));

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Come `isoDate`, ma per i filtri "entro questa data": una data SENZA ora indica tutto quel giorno.
 * `?endDate=2026-10-31` deve includere un intervallo che finisce il 31 ottobre alle 18:00;
 * con la mezzanotte (00:00) verrebbe escluso. Diventa quindi 2026-10-31T23:59:59.999Z (date in UTC).
 */
export const isoDateEndOfDay = isoDateText.transform((text) =>
  DATE_ONLY.test(text) ? new Date(Date.parse(text) + DAY_MS - 1) : new Date(text));

/** Parametri di paginazione dell'elenco: ?page=2&limit=20 (stringhe numeriche nell'URL). */
export const pagination = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
};

export const idParams = z.strictObject({ id: objectId });
