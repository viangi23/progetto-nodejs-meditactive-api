import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import express from 'express';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { createUser, getGoals, resetData, startTestApp, stopTestApp } from './helpers.js';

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

describe('Protezione dalla NoSQL injection', () => {
  it('login-style: un operatore al posto dell\'email nel corpo viene rifiutato (400)', async () => {
    const res = await api.post('/api/users').send({ email: { $gt: '' }, name: 'A', surname: 'B' });
    expect(res.status).toBe(400);
  });

  it('un operatore al posto dell\'id utente nel corpo viene rifiutato', async () => {
    const res = await api.post('/api/intervals').send({ startDate: '2026-10-01', endDate: '2026-10-31', user: { $ne: null } });
    expect(res.status).toBe(400);
  });

  it('operatori nell\'URL (?user[$ne]=x, ?goals[$in]=x) non vengono eseguiti', async () => {
    await api.post('/api/intervals').send({ startDate: '2026-10-01', endDate: '2026-10-31', user: user.id });

    for (const query of ['user[$ne]=000000000000000000000000', 'goals[$in]=x', 'startDate[$gt]=2000-01-01', '$where=1']) {
      const res = await api.get(`/api/intervals?${query}`);
      expect(res.status, query).toBe(400); // mai un 200 con tutti i dati
    }
  });

  it('un id sotto forma di oggetto nell\'URL viene rifiutato', async () => {
    expect((await api.get('/api/users/%7B%22$ne%22:1%7D')).status).toBe(400);
  });

  it('un campo extra come $where nel corpo viene rifiutato', async () => {
    const res = await api.post('/api/users').send({ email: 'x@example.com', name: 'A', surname: 'B', $where: 'sleep(1000)' });
    expect(res.status).toBe(400);
  });

  it('i filtri legittimi continuano a funzionare con sanitizeFilter attivo (operatori marcati come trusted)', async () => {
    const created = await api.post('/api/intervals').send({ startDate: '2026-10-01', endDate: '2026-10-31', user: user.id, goals: [goals[0].id] });
    const res = await api.get(`/api/intervals?goals=${goals[0].id}&startDate=2026-09-01&endDate=2026-12-31`);

    expect(res.status).toBe(200);
    expect(res.body.map((i) => i.id)).toEqual([created.body.id]);
  });
});

describe('Gestione degli errori e sicurezza HTTP', () => {
  it('JSON malformato: 400 con messaggio chiaro', async () => {
    const res = await api.post('/api/users').set('Content-Type', 'application/json').send('{"email": ');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/JSON/);
  });

  it.each(['/api/users/%', '/api/intervals/%E0%A4%A', '/api/users/%/intervals'])('indirizzo codificato male (%s): 400, non 500', async (path) => {
    const res = await api.get(path);
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ error: { status: 400, message: expect.stringMatching(/indirizzo/) } });
  });

  it('corpo mancante o non JSON: 400 (non 500)', async () => {
    expect((await api.post('/api/users')).status).toBe(400);
    expect((await api.post('/api/users').set('Content-Type', 'text/plain').send('ciao')).status).toBe(400);
  });

  it('corpo troppo grande: 413', async () => {
    const res = await api.post('/api/users').send({ email: 'a@b.it', name: 'x'.repeat(20_000), surname: 'B' });
    expect(res.status).toBe(413);
  });

  it('rotta inesistente: 404 in JSON', async () => {
    const res = await api.get('/api/inesistente');
    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/json/);
    expect(res.body.error.message).toMatch(/non trovata/);
  });

  it('tutti gli errori hanno la stessa forma { error: { status, message } }', async () => {
    const res = await api.get('/api/users/xyz');
    expect(res.body).toEqual({ error: { status: 400, message: expect.any(String), details: expect.any(Array) } });
  });

  it('header di sicurezza (helmet) presenti e x-powered-by assente', async () => {
    const res = await api.get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('un errore imprevisto restituisce 500 senza rivelare dettagli interni', async () => {
    const app = express();
    app.get('/boom', () => { throw new Error('password del database: segretissima'); });
    app.use(errorHandler);

    const originalError = console.error;
    console.error = () => {}; // silenzia il log atteso
    const res = await request(app).get('/boom');
    console.error = originalError;

    expect(res.status).toBe(500);
    expect(res.body.error.message).toBe('Errore interno del server');
    expect(JSON.stringify(res.body)).not.toContain('segretissima');
  });
});
