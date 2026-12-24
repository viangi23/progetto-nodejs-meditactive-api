import { z } from 'zod';
import { LIMITS, MESSAGES } from '../constants.js';
import { isoDate, isoDateEndOfDay, objectId, pagination } from './common.js';

const goalIds = z
  .array(objectId)
  .max(LIMITS.goalsPerInterval, MESSAGES.tooManyGoals)
  .refine((ids) => new Set(ids).size === ids.length, 'Gli obiettivi non possono essere ripetuti');

const endNotBeforeStart = (data) => !data.startDate || !data.endDate || data.endDate >= data.startDate;
const endNotBeforeStartMessage = { message: MESSAGES.endBeforeStart, path: ['endDate'] };

export const createIntervalBody = z
  .strictObject({ startDate: isoDate, endDate: isoDate, user: objectId, goals: goalIds.default([]) })
  .refine(endNotBeforeStart, endNotBeforeStartMessage);

export const replaceIntervalBody = createIntervalBody; // PUT sostituisce tutto

export const patchIntervalBody = z
  .strictObject({ startDate: isoDate.optional(), endDate: isoDate.optional(), user: objectId.optional(), goals: goalIds.optional() })
  .refine((body) => Object.keys(body).length > 0, 'Indica almeno un campo da modificare')
  .refine(endNotBeforeStart, endNotBeforeStartMessage);

/** ?goals=<id>[,<id>]&match=all|any&startDate=...&endDate=...&user=<id>&page=1&limit=50 */
const goalsFilter = z
  .union([z.string(), z.array(z.string())]) // ?goals=a,b  oppure  ?goals=a&goals=b
  .transform((value) => (Array.isArray(value) ? value : [value]).flatMap((part) => part.split(',')).map((part) => part.trim()).filter(Boolean))
  .pipe(z.array(objectId).max(LIMITS.goalsPerInterval, MESSAGES.tooManyGoals));

export const listIntervalsQuery = z.strictObject({
  user: objectId.optional(),
  goals: goalsFilter.optional(),
  match: z.enum(['all', 'any']).default('all'),
  startDate: isoDate.optional(),
  endDate: isoDateEndOfDay.optional(), // senza ora: tutto quel giorno
  ...pagination,
});

/** /api/users/:id/intervals: gli stessi filtri, ma l'utente è già nell'indirizzo. */
export const listUserIntervalsQuery = listIntervalsQuery.omit({ user: true });

export const intervalGoalParams = z.strictObject({ id: objectId, goalId: objectId });
