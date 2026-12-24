import { describe, expect, it } from 'vitest';
import { Interval } from '../src/models/Interval.js';
import { User } from '../src/models/User.js';
import { createIntervalBody } from '../src/validators/interval.js';
import { createUserBody } from '../src/validators/user.js';

const id = '64b7f0f0f0f0f0f0f0f0f0f0';
const user = (overrides) => ({ email: 'a@example.com', name: 'A', surname: 'B', ...overrides });
const interval = (overrides) => ({ startDate: '2026-10-01', endDate: '2026-10-31', user: id, goals: [], ...overrides });
const longEmail = (length) => `${'a'.repeat(length - '@example.com'.length)}@example.com`;
const goalIds = (count) => Array.from({ length: count }, (_, index) => index.toString(16).padStart(24, '0'));

/** Messaggi di errore di Zod e di Mongoose per gli stessi dati. */
const zodMessages = (schema, data) => (schema.safeParse(data).error?.issues ?? []).map((issue) => issue.message);
async function mongooseMessages(Model, data) {
  const error = await new Model(data).validate().then(() => null, (reason) => reason);
  return Object.values(error?.errors ?? {}).map((e) => e.message);
}

describe('Zod e Mongoose applicano le stesse regole, con gli stessi messaggi', () => {
  it.each([
    ['email di 254 caratteri', User, createUserBody, user({ email: longEmail(254) }), []],
    ['email di 255 caratteri', User, createUserBody, user({ email: longEmail(255) }), ["L'email può avere al massimo 254 caratteri"]],
    ['email con dominio non valido', User, createUserBody, user({ email: 'a@b.c' }), ["L'email non è valida"]],
    ['nome di 81 caratteri', User, createUserBody, user({ name: 'x'.repeat(81) }), ['Il nome può avere al massimo 80 caratteri']],
    ['cognome vuoto', User, createUserBody, user({ surname: ' ' }), ['Il cognome è obbligatorio']],
    ['fine prima dell\'inizio', Interval, createIntervalBody, interval({ endDate: '2026-09-01' }), ['La data di fine non può precedere la data di inizio']],
    ['50 obiettivi', Interval, createIntervalBody, interval({ goals: goalIds(50) }), []],
    ['51 obiettivi', Interval, createIntervalBody, interval({ goals: goalIds(51) }), ['Un intervallo può avere al massimo 50 obiettivi']],
  ])('%s', async (_case, Model, schema, data, expected) => {
    expect(zodMessages(schema, data)).toEqual(expected);
    expect(await mongooseMessages(Model, data)).toEqual(expected);
  });
});
