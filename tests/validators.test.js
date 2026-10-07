import { describe, expect, it } from 'vitest';
import { buildIntervalFilter } from '../src/controllers/intervalController.js';
import { isoDate, objectId } from '../src/validators/common.js';
import { createIntervalBody, listIntervalsQuery } from '../src/validators/interval.js';
import { createUserBody } from '../src/validators/user.js';

describe('isoDate', () => {
  it.each(['2026-10-07', '2026-10-07T08:30', '2026-10-07T08:30:15Z', '2026-10-07T08:30:15.123+02:00', '2024-02-29'])('accetta %s', (text) => {
    expect(isoDate.parse(text)).toBeInstanceOf(Date);
  });

  it.each(['2026-02-31', '2026-13-01', '2025-02-29', '07/10/2026', '2026-10-7', 'oggi', '', '2026-10-07 08:30'])('rifiuta %s', (text) => {
    expect(isoDate.safeParse(text).success).toBe(false);
  });

  it('rifiuta valori che non sono stringhe', () => {
    expect(isoDate.safeParse(20261007).success).toBe(false);
    expect(isoDate.safeParse({ $gt: '' }).success).toBe(false);
  });
});

describe('objectId', () => {
  it('accetta 24 caratteri esadecimali', () => {
    expect(objectId.safeParse('64b7f0f0f0f0f0f0f0f0f0f0').success).toBe(true);
  });

  it.each(['', 'abc', '64b7f0f0f0f0f0f0f0f0f0f', '64b7f0f0f0f0f0f0f0f0f0fg', { $ne: 1 }, 123])('rifiuta %j', (value) => {
    expect(objectId.safeParse(value).success).toBe(false);
  });
});

describe('createUserBody', () => {
  it('ripulisce i dati', () => {
    expect(createUserBody.parse({ email: '  A@B.IT ', name: ' x ', surname: ' y ' })).toEqual({ email: 'a@b.it', name: 'x', surname: 'y' });
  });
});

describe('createIntervalBody', () => {
  const user = '64b7f0f0f0f0f0f0f0f0f0f0';

  it('converte le date e usa [] come obiettivi predefiniti', () => {
    const parsed = createIntervalBody.parse({ startDate: '2026-10-01', endDate: '2026-10-31', user });
    expect(parsed.startDate).toEqual(new Date('2026-10-01'));
    expect(parsed.goals).toEqual([]);
  });

  it('rifiuta una fine precedente all\'inizio', () => {
    const result = createIntervalBody.safeParse({ startDate: '2026-10-31', endDate: '2026-10-01', user });
    expect(result.success).toBe(false);
    expect(result.error.issues[0].path).toEqual(['endDate']);
  });
});

describe('listIntervalsQuery', () => {
  const id1 = '64b7f0f0f0f0f0f0f0f0f0f1';
  const id2 = '64b7f0f0f0f0f0f0f0f0f0f2';

  it('trasforma "goals" in un array di id (lista separata da virgole o parametro ripetuto)', () => {
    expect(listIntervalsQuery.parse({ goals: `${id1}, ${id2}` }).goals).toEqual([id1, id2]);
    expect(listIntervalsQuery.parse({ goals: [id1, id2] }).goals).toEqual([id1, id2]);
  });

  it('applica i valori predefiniti', () => {
    expect(listIntervalsQuery.parse({})).toMatchObject({ match: 'all', page: 1, limit: 50 });
  });
});

describe('buildIntervalFilter', () => {
  it('senza parametri il filtro è vuoto', () => {
    expect(buildIntervalFilter({})).toEqual({});
  });

  it('costruisce $all / $in per gli obiettivi e $gte / $lte per le date', () => {
    const start = new Date('2026-10-01');
    const end = new Date('2026-10-31');

    const all = buildIntervalFilter({ goals: ['a'], match: 'all', startDate: start, endDate: end });
    // toMatchObject: gli oggetti hanno anche un simbolo interno di Mongoose ("trusted")
    expect(all.goals).toMatchObject({ $all: ['a'] });
    expect(all.startDate).toMatchObject({ $gte: start });
    expect(all.endDate).toMatchObject({ $lte: end });

    expect(buildIntervalFilter({ goals: ['a', 'b'], match: 'any' }).goals).toMatchObject({ $in: ['a', 'b'] });
  });

  it('marca gli operatori come "trusted" per sanitizeFilter', () => {
    const { startDate } = buildIntervalFilter({ startDate: new Date('2026-10-01') });
    const symbols = Object.getOwnPropertySymbols(startDate).map(String);
    expect(symbols).toContain('Symbol(mongoose#trustedSymbol)');
  });
});
