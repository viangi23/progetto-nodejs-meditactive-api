import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createInterval, createUser, getGoals, resetData, startTestApp, stopTestApp } from './helpers.js';

let api;
let user;
let goals;

beforeAll(async () => {
  api = await startTestApp();
  goals = await getGoals(api);
});
afterAll(stopTestApp);
beforeEach(async () => {
  await resetData();
  user = await createUser(api);
});

const october = (extra = {}) => ({ startDate: '2026-10-01', endDate: '2026-10-31', ...extra });

describe('POST /api/intervals', () => {
  it('crea un intervallo con gli obiettivi: 201, Location e obiettivi espansi', async () => {
    const res = await api.post('/api/intervals').send(october({ user: user.id, goals: [goals[0].id, goals[1].id] }));

    expect(res.status).toBe(201);
    expect(res.headers.location).toBe(`/api/intervals/${res.body.id}`);
    expect(res.body).toMatchObject({ user: user.id, startDate: '2026-10-01T00:00:00.000Z', endDate: '2026-10-31T00:00:00.000Z' });
    expect(res.body.goals.map((g) => g.id).sort()).toEqual([goals[0].id, goals[1].id].sort());
    expect(res.body.goals[0]).toHaveProperty('title');
  });

  it('gli obiettivi sono facoltativi (si possono associare dopo)', async () => {
    const res = await api.post('/api/intervals').send(october({ user: user.id }));
    expect(res.status).toBe(201);
    expect(res.body.goals).toEqual([]);
  });

  it('accetta anche data e ora ISO', async () => {
    const res = await api.post('/api/intervals').send({ startDate: '2026-10-01T08:00:00Z', endDate: '2026-10-01T20:30:00Z', user: user.id });
    expect(res.status).toBe(201);
    expect(res.body.endDate).toBe('2026-10-01T20:30:00.000Z');
  });

  it.each([
    ['data di fine prima dell\'inizio', { startDate: '2026-10-31', endDate: '2026-10-01' }, 'endDate'],
    ['data inesistente (31 febbraio)', { startDate: '2026-02-31', endDate: '2026-03-10' }, 'startDate'],
    ['formato data errato', { startDate: '01/10/2026', endDate: '2026-10-31' }, 'startDate'],
    ['data di inizio mancante', { endDate: '2026-10-31' }, 'startDate'],
    ['data di fine mancante', { startDate: '2026-10-01' }, 'endDate'],
  ])('400: %s', async (_label, dates, field) => {
    const res = await api.post('/api/intervals').send({ ...dates, user: user.id });
    expect(res.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field)).toContain(field);
  });

  it('accetta un intervallo di un solo giorno (inizio = fine)', async () => {
    const res = await api.post('/api/intervals').send({ startDate: '2026-10-07', endDate: '2026-10-07', user: user.id });
    expect(res.status).toBe(201);
  });

  it('400 se l\'utente manca, non è valido o non esiste', async () => {
    expect((await api.post('/api/intervals').send(october())).status).toBe(400);
    expect((await api.post('/api/intervals').send(october({ user: 'abc' }))).status).toBe(400);

    const ghost = await api.post('/api/intervals').send(october({ user: '64b7f0f0f0f0f0f0f0f0f0f0' }));
    expect(ghost.status).toBe(400);
    expect(ghost.body.error.message).toBe('Utente non trovato');
  });

  it('400 se un obiettivo non esiste, è ripetuto o non è un id', async () => {
    const missing = await api.post('/api/intervals').send(october({ user: user.id, goals: ['64b7f0f0f0f0f0f0f0f0f0f0'] }));
    expect(missing.status).toBe(400);
    expect(missing.body.error.message).toBe('Obiettivo non trovato');

    expect((await api.post('/api/intervals').send(october({ user: user.id, goals: [goals[0].id, goals[0].id] }))).status).toBe(400);
    expect((await api.post('/api/intervals').send(october({ user: user.id, goals: ['no'] }))).status).toBe(400);
  });
});

describe('GET, PUT, PATCH, DELETE /api/intervals/:id', () => {
  it('GET restituisce l\'intervallo; 404 se non esiste', async () => {
    const interval = await createInterval(api, october({ user: user.id, goals: [goals[0].id] }));

    const res = await api.get(`/api/intervals/${interval.id}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(interval);
    expect((await api.get('/api/intervals/64b7f0f0f0f0f0f0f0f0f0f0')).status).toBe(404);
  });

  it('PUT sostituisce l\'intervallo (gli obiettivi non indicati vengono tolti)', async () => {
    const interval = await createInterval(api, october({ user: user.id, goals: [goals[0].id] }));

    const res = await api.put(`/api/intervals/${interval.id}`).send({ startDate: '2026-11-01', endDate: '2026-11-30', user: user.id });

    expect(res.status).toBe(200);
    expect(res.body.startDate).toBe('2026-11-01T00:00:00.000Z');
    expect(res.body.goals).toEqual([]);
  });

  it('PATCH modifica solo i campi indicati', async () => {
    const interval = await createInterval(api, october({ user: user.id, goals: [goals[0].id] }));

    const res = await api.patch(`/api/intervals/${interval.id}`).send({ endDate: '2026-12-31' });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ startDate: '2026-10-01T00:00:00.000Z', endDate: '2026-12-31T00:00:00.000Z' });
    expect(res.body.goals).toHaveLength(1);
  });

  it('PATCH rifiuta una fine precedente all\'inizio SALVATO (controllo sul documento, non solo sul corpo)', async () => {
    const interval = await createInterval(api, october({ user: user.id }));

    const endBeforeStart = await api.patch(`/api/intervals/${interval.id}`).send({ endDate: '2026-09-01' });
    expect(endBeforeStart.status).toBe(400);

    const startAfterEnd = await api.patch(`/api/intervals/${interval.id}`).send({ startDate: '2026-12-01' });
    expect(startAfterEnd.status).toBe(400);

    expect((await api.get(`/api/intervals/${interval.id}`)).body).toEqual(interval); // nulla è cambiato
  });

  it('PATCH con corpo vuoto o con un utente inesistente: 400', async () => {
    const interval = await createInterval(api, october({ user: user.id }));
    expect((await api.patch(`/api/intervals/${interval.id}`).send({})).status).toBe(400);
    expect((await api.patch(`/api/intervals/${interval.id}`).send({ user: '64b7f0f0f0f0f0f0f0f0f0f0' })).status).toBe(400);
  });

  it('PUT/PATCH/DELETE su un intervallo inesistente: 404', async () => {
    const ghost = '/api/intervals/64b7f0f0f0f0f0f0f0f0f0f0';
    expect((await api.put(ghost).send(october({ user: user.id }))).status).toBe(404);
    expect((await api.patch(ghost).send({ endDate: '2026-12-31' })).status).toBe(404);
    expect((await api.delete(ghost)).status).toBe(404);
  });

  it('DELETE elimina l\'intervallo: 204, poi 404', async () => {
    const interval = await createInterval(api, october({ user: user.id }));

    const res = await api.delete(`/api/intervals/${interval.id}`);
    expect(res.status).toBe(204);
    expect((await api.get(`/api/intervals/${interval.id}`)).status).toBe(404);
  });
});

describe('Associazione degli obiettivi a un intervallo', () => {
  it('PUT /api/intervals/:id/goals/:goalId associa un obiettivo ed è idempotente', async () => {
    const interval = await createInterval(api, october({ user: user.id }));
    const url = `/api/intervals/${interval.id}/goals/${goals[2].id}`;

    const first = await api.put(url);
    const second = await api.put(url); // ripetuta: nessun duplicato

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(second.body.goals).toHaveLength(1);
    expect(second.body.goals[0].id).toBe(goals[2].id);
  });

  it('si possono associare più obiettivi', async () => {
    const interval = await createInterval(api, october({ user: user.id }));
    await api.put(`/api/intervals/${interval.id}/goals/${goals[0].id}`);
    await api.put(`/api/intervals/${interval.id}/goals/${goals[1].id}`);

    const res = await api.get(`/api/intervals/${interval.id}/goals`);
    expect(res.status).toBe(200);
    expect(res.body.map((g) => g.id).sort()).toEqual([goals[0].id, goals[1].id].sort());
  });

  it('404 se l\'intervallo o l\'obiettivo non esistono', async () => {
    const interval = await createInterval(api, october({ user: user.id }));
    const ghost = '64b7f0f0f0f0f0f0f0f0f0f0';

    expect((await api.put(`/api/intervals/${ghost}/goals/${goals[0].id}`)).status).toBe(404);
    expect((await api.put(`/api/intervals/${interval.id}/goals/${ghost}`)).status).toBe(404);
    expect((await api.put(`/api/intervals/${interval.id}/goals/abc`)).status).toBe(400);
    expect((await api.get(`/api/intervals/${ghost}/goals`)).status).toBe(404);
  });

  it('DELETE /api/intervals/:id/goals/:goalId rimuove l\'associazione (204); se non esiste 404', async () => {
    const interval = await createInterval(api, october({ user: user.id, goals: [goals[0].id, goals[1].id] }));
    const url = `/api/intervals/${interval.id}/goals/${goals[0].id}`;

    expect((await api.delete(url)).status).toBe(204);
    expect((await api.get(`/api/intervals/${interval.id}`)).body.goals.map((g) => g.id)).toEqual([goals[1].id]);
    expect((await api.delete(url)).status).toBe(404); // già rimossa
  });
});

describe('GET /api/intervals — elenco e filtri', () => {
  let a;
  let b;
  let c;
  let other;

  beforeEach(async () => {
    other = await createUser(api, { email: 'altro@example.com' });
    // a: ottobre, obiettivi 0 e 1 · b: novembre, obiettivo 1 · c: dicembre, obiettivi 0, 1, 2 (altro utente)
    a = await createInterval(api, { startDate: '2026-10-01', endDate: '2026-10-31', user: user.id, goals: [goals[0].id, goals[1].id] });
    b = await createInterval(api, { startDate: '2026-11-01', endDate: '2026-11-30', user: user.id, goals: [goals[1].id] });
    c = await createInterval(api, { startDate: '2026-12-01', endDate: '2026-12-31', user: other.id, goals: [goals[0].id, goals[1].id, goals[2].id] });
  });

  const ids = (res) => res.body.map((i) => i.id);

  it('senza filtri restituisce tutti gli intervalli ordinati per data di inizio', async () => {
    const res = await api.get('/api/intervals');
    expect(res.status).toBe(200);
    expect(ids(res)).toEqual([a.id, b.id, c.id]);
    expect(res.headers['x-total-count']).toBe('3');
  });

  it('filtra per obiettivo incluso', async () => {
    expect(ids(await api.get(`/api/intervals?goals=${goals[0].id}`)).sort()).toEqual([a.id, c.id].sort());
    expect(ids(await api.get(`/api/intervals?goals=${goals[2].id}`))).toEqual([c.id]);
  });

  it('più obiettivi: per default servono TUTTI (match=all), con match=any basta uno', async () => {
    const list = `${goals[0].id},${goals[2].id}`;
    expect(ids(await api.get(`/api/intervals?goals=${list}`))).toEqual([c.id]);
    expect(ids(await api.get(`/api/intervals?goals=${list}&match=any`)).sort()).toEqual([a.id, c.id].sort());
    // anche con il parametro ripetuto
    expect(ids(await api.get(`/api/intervals?goals=${goals[0].id}&goals=${goals[2].id}`))).toEqual([c.id]);
  });

  it('filtra per data di inizio (da quel giorno in poi)', async () => {
    expect(ids(await api.get('/api/intervals?startDate=2026-11-01'))).toEqual([b.id, c.id]);
  });

  it('filtra per data di fine (entro quel giorno)', async () => {
    expect(ids(await api.get('/api/intervals?endDate=2026-11-30'))).toEqual([a.id, b.id]);
  });

  it('una data di fine senza ora include tutto quel giorno', async () => {
    const evening = await createInterval(api, { startDate: '2026-10-05T07:00:00Z', endDate: '2026-10-31T18:00:00Z', user: user.id });

    expect(ids(await api.get('/api/intervals?endDate=2026-10-31'))).toEqual([a.id, evening.id]);
    expect(ids(await api.get('/api/intervals?endDate=2026-10-30'))).toEqual([]);
    // con l'ora indicata il confine resta quello preciso
    expect(ids(await api.get('/api/intervals?endDate=2026-10-31T12:00:00Z'))).toEqual([a.id]);
  });

  it('data di inizio e di fine insieme: intervalli compresi nel periodo', async () => {
    expect(ids(await api.get('/api/intervals?startDate=2026-10-15&endDate=2026-12-31'))).toEqual([b.id, c.id]);
    expect(ids(await api.get('/api/intervals?startDate=2026-10-01&endDate=2026-10-31'))).toEqual([a.id]);
  });

  it('X-Total-Count conta tutti i risultati del filtro, non solo la pagina', async () => {
    const res = await api.get(`/api/intervals?goals=${goals[1].id}&match=any&startDate=2026-10-15&limit=1`);
    expect(ids(res)).toEqual([b.id]);
    expect(res.headers['x-total-count']).toBe('2'); // b e c: a inizia prima
  });

  it('combina i filtri (obiettivo + data + utente)', async () => {
    const res = await api.get(`/api/intervals?goals=${goals[1].id}&startDate=2026-11-01&user=${user.id}`);
    expect(ids(res)).toEqual([b.id]);
  });

  it('un filtro senza risultati restituisce [] con 200', async () => {
    const res = await api.get('/api/intervals?startDate=2030-01-01');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('pagina i risultati', async () => {
    const res = await api.get('/api/intervals?limit=2&page=2');
    expect(ids(res)).toEqual([c.id]);
    expect(res.headers['x-total-count']).toBe('3');
  });

  it.each([
    ['obiettivo non valido', '?goals=abc'],
    ['data non valida', '?startDate=ieri'],
    ['match sconosciuto', '?match=boh'],
    ['parametro sconosciuto', '?colore=blu'],
    ['utente non valido', '?user=1'],
  ])('400 per un filtro non valido (%s)', async (_label, query) => {
    expect((await api.get(`/api/intervals${query}`)).status).toBe(400);
  });
});
