import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createInterval, createUser, resetData, startTestApp, stopTestApp, validUser } from './helpers.js';

let api;
beforeAll(async () => { api = await startTestApp(); });
afterAll(stopTestApp);
beforeEach(resetData);

describe('POST /api/users', () => {
  it('crea un utente: 201, header Location e corpo con id', async () => {
    const res = await api.post('/api/users').send(validUser());

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ email: 'andrea@example.com', name: 'Andrea', surname: 'Viani' });
    expect(res.body.id).toMatch(/^[0-9a-f]{24}$/);
    expect(res.headers.location).toBe(`/api/users/${res.body.id}`);
    expect(res.body).not.toHaveProperty('_id'); // dettagli interni del database non esposti
    expect(res.body).not.toHaveProperty('__v');
  });

  it('normalizza l\'email (minuscolo, senza spazi) e pulisce nome e cognome', async () => {
    const res = await api.post('/api/users').send({ email: '  ANDREA@Example.COM ', name: '  Andrea ', surname: ' Viani  ' });
    expect(res.body).toMatchObject({ email: 'andrea@example.com', name: 'Andrea', surname: 'Viani' });
  });

  it.each([
    ['email mancante', { name: 'A', surname: 'B' }, 'email'],
    ['email non valida', { email: 'non-una-email', name: 'A', surname: 'B' }, 'email'],
    ['nome mancante', { email: 'a@b.it', surname: 'B' }, 'name'],
    ['nome vuoto', { email: 'a@b.it', name: '   ', surname: 'B' }, 'name'],
    ['cognome mancante', { email: 'a@b.it', name: 'A' }, 'surname'],
    ['tipo sbagliato', { email: 'a@b.it', name: 123, surname: 'B' }, 'name'],
  ])('rifiuta i dati non validi con 400 (%s)', async (_label, body, field) => {
    const res = await api.post('/api/users').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.status).toBe(400);
    expect(res.body.error.details.map((d) => d.field)).toContain(field);
  });

  it('rifiuta i campi sconosciuti (es. tentativo di impostare un id o un ruolo)', async () => {
    const res = await api.post('/api/users').send({ ...validUser(), role: 'admin' });
    expect(res.status).toBe(400);
  });

  it('rifiuta un\'email già registrata con 409 Conflict (anche con maiuscole diverse)', async () => {
    await createUser(api);
    const res = await api.post('/api/users').send(validUser({ email: 'ANDREA@example.com' }));

    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/email/);
  });
});

describe('GET /api/users', () => {
  it('restituisce un array vuoto se non ci sono utenti', async () => {
    const res = await api.get('/api/users');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
    expect(res.headers['x-total-count']).toBe('0');
  });

  it('elenca gli utenti con paginazione e totale', async () => {
    for (let i = 1; i <= 5; i += 1) await createUser(api, { email: `utente${i}@example.com` });

    const page1 = await api.get('/api/users?page=1&limit=2');
    const page3 = await api.get('/api/users?page=3&limit=2');

    expect(page1.body.map((u) => u.email)).toEqual(['utente1@example.com', 'utente2@example.com']);
    expect(page3.body.map((u) => u.email)).toEqual(['utente5@example.com']);
    expect(page1.headers['x-total-count']).toBe('5');
  });

  it('rifiuta parametri di paginazione non validi', async () => {
    expect((await api.get('/api/users?limit=1000')).status).toBe(400);
    expect((await api.get('/api/users?page=0')).status).toBe(400);
    expect((await api.get('/api/users?pagina=1')).status).toBe(400); // parametro sconosciuto
  });
});

describe('GET /api/users/:id', () => {
  it('restituisce l\'utente', async () => {
    const user = await createUser(api);
    const res = await api.get(`/api/users/${user.id}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual(user);
  });

  it('404 se non esiste', async () => {
    const res = await api.get('/api/users/64b7f0f0f0f0f0f0f0f0f0f0');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('Utente non trovato');
  });

  it('400 se l\'id non è valido', async () => {
    expect((await api.get('/api/users/123')).status).toBe(400);
  });
});

describe('PUT /api/users/:id', () => {
  it('sostituisce tutti i campi', async () => {
    const user = await createUser(api);
    const res = await api.put(`/api/users/${user.id}`).send({ email: 'nuova@example.com', name: 'Mario', surname: 'Rossi' });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: user.id, email: 'nuova@example.com', name: 'Mario', surname: 'Rossi' });
  });

  it('400 se manca un campo (PUT richiede la risorsa completa)', async () => {
    const user = await createUser(api);
    expect((await api.put(`/api/users/${user.id}`).send({ name: 'Mario' })).status).toBe(400);
  });

  it('409 se la nuova email appartiene a un altro utente', async () => {
    await createUser(api, { email: 'primo@example.com' });
    const second = await createUser(api, { email: 'secondo@example.com' });

    const res = await api.put(`/api/users/${second.id}`).send(validUser({ email: 'primo@example.com' }));
    expect(res.status).toBe(409);
  });

  it('404 se l\'utente non esiste', async () => {
    expect((await api.put('/api/users/64b7f0f0f0f0f0f0f0f0f0f0').send(validUser())).status).toBe(404);
  });
});

describe('PATCH /api/users/:id', () => {
  it('modifica solo i campi indicati', async () => {
    const user = await createUser(api);
    const res = await api.patch(`/api/users/${user.id}`).send({ surname: 'Bianchi' });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ email: 'andrea@example.com', name: 'Andrea', surname: 'Bianchi' });
  });

  it('400 con corpo vuoto o campi non validi', async () => {
    const user = await createUser(api);
    expect((await api.patch(`/api/users/${user.id}`).send({})).status).toBe(400);
    expect((await api.patch(`/api/users/${user.id}`).send({ email: 'xx' })).status).toBe(400);
  });
});

describe('DELETE /api/users/:id', () => {
  it('elimina l\'utente: 204 senza corpo; poi 404', async () => {
    const user = await createUser(api);

    const res = await api.delete(`/api/users/${user.id}`);
    expect(res.status).toBe(204);
    expect(res.text).toBe('');
    expect((await api.get(`/api/users/${user.id}`)).status).toBe(404);
    expect((await api.delete(`/api/users/${user.id}`)).status).toBe(404);
  });

  it('elimina anche gli intervalli dell\'utente (nessun dato orfano)', async () => {
    const owner = await createUser(api, { email: 'owner@example.com' });
    const other = await createUser(api, { email: 'other@example.com' });
    await createInterval(api, { startDate: '2026-10-01', endDate: '2026-10-31', user: owner.id });
    const kept = await createInterval(api, { startDate: '2026-11-01', endDate: '2026-11-30', user: other.id });

    await api.delete(`/api/users/${owner.id}`);

    const remaining = await api.get('/api/intervals');
    expect(remaining.body.map((i) => i.id)).toEqual([kept.id]);
  });
});

describe('GET /api/users/:id/intervals', () => {
  it('elenca gli intervalli del solo utente indicato', async () => {
    const a = await createUser(api, { email: 'a@example.com' });
    const b = await createUser(api, { email: 'b@example.com' });
    await createInterval(api, { startDate: '2026-10-01', endDate: '2026-10-07', user: a.id });
    await createInterval(api, { startDate: '2026-10-08', endDate: '2026-10-14', user: a.id });
    await createInterval(api, { startDate: '2026-10-01', endDate: '2026-10-07', user: b.id });

    const res = await api.get(`/api/users/${a.id}/intervals`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.every((i) => i.user === a.id)).toBe(true);
  });

  it('accetta gli stessi filtri e la paginazione, ma non un altro utente', async () => {
    const a = await createUser(api, { email: 'a@example.com' });
    const b = await createUser(api, { email: 'b@example.com' });
    await createInterval(api, { startDate: '2026-10-01', endDate: '2026-10-07', user: a.id });
    const november = await createInterval(api, { startDate: '2026-11-01', endDate: '2026-11-07', user: a.id });

    const filtered = await api.get(`/api/users/${a.id}/intervals?startDate=2026-11-01`);
    expect(filtered.body.map((i) => i.id)).toEqual([november.id]);

    const page = await api.get(`/api/users/${a.id}/intervals?limit=1`);
    expect(page.body).toHaveLength(1);
    expect(page.headers['x-total-count']).toBe('2');

    expect((await api.get(`/api/users/${a.id}/intervals?user=${b.id}`)).status).toBe(400);
  });

  it('per un utente inesistente risponde 404, non una lista vuota', async () => {
    const res = await api.get('/api/users/0123456789abcdef01234567/intervals');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('Utente non trovato');
  });
});
