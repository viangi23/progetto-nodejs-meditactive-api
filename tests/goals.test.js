import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DEFAULT_GOALS } from '../src/seed/goals.js';
import { seedGoals } from '../src/seed/goals.js';
import { startTestApp, stopTestApp } from './helpers.js';

let api;
beforeAll(async () => { api = await startTestApp(); });
afterAll(stopTestApp);

describe('Obiettivi predefiniti', () => {
  it('GET /api/goals elenca gli obiettivi predefiniti', async () => {
    const res = await api.get('/api/goals');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(DEFAULT_GOALS.length);
    expect(res.headers['x-total-count']).toBe(String(DEFAULT_GOALS.length));
    expect(res.body[0]).toEqual(expect.objectContaining({ id: expect.any(String), title: expect.any(String), coins: expect.any(Number) }));
  });

  it('il seed si può rilanciare senza creare duplicati', async () => {
    const total = await seedGoals();
    expect(total).toBe(DEFAULT_GOALS.length);
  });

  it('filtra per categoria', async () => {
    const res = await api.get('/api/goals?category=salute');
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.every((goal) => goal.category === 'salute')).toBe(true);
  });

  it('400 per una categoria sconosciuta', async () => {
    expect((await api.get('/api/goals?category=inventata')).status).toBe(400);
  });

  it('GET /api/goals/:id restituisce un obiettivo; 404 se non esiste; 400 se l\'id è malformato', async () => {
    const [first] = (await api.get('/api/goals')).body;

    expect((await api.get(`/api/goals/${first.id}`)).body).toEqual(first);
    expect((await api.get('/api/goals/64b7f0f0f0f0f0f0f0f0f0f0')).status).toBe(404);
    expect((await api.get('/api/goals/xyz')).status).toBe(400);
  });

  it('gli obiettivi sono in sola lettura: nessuna rotta di scrittura', async () => {
    expect((await api.post('/api/goals').send({ title: 'x' })).status).toBe(404);
    const [first] = (await api.get('/api/goals')).body;
    expect((await api.delete(`/api/goals/${first.id}`)).status).toBe(404);
  });
});
