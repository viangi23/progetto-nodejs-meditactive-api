import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { inject } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/db.js';
import { Goal } from '../src/models/Goal.js';
import { Interval } from '../src/models/Interval.js';
import { User } from '../src/models/User.js';
import { seedGoals } from '../src/seed/goals.js';

/** Collega Mongoose a un database NUOVO e isolato per il file di test, carica gli obiettivi e restituisce l'app. */
export async function startTestApp() {
  const baseUri = inject('mongoUri');
  await connectDatabase(`${baseUri}test_${randomUUID().slice(0, 8)}`);
  await Promise.all([User.init(), Interval.init(), Goal.init()]); // crea gli indici (email univoca)
  await seedGoals();
  return request(createApp());
}

/** Svuota utenti e intervalli (gli obiettivi predefiniti restano). */
export async function resetData() {
  await Promise.all([User.deleteMany({}), Interval.deleteMany({})]);
}

export async function stopTestApp() {
  await mongoose.connection.dropDatabase();
  await disconnectDatabase();
}

export const validUser = (overrides = {}) => ({ email: 'andrea@example.com', name: 'Andrea', surname: 'Viani', ...overrides });

/** Crea un utente tramite l'API e lo restituisce. */
export async function createUser(api, overrides) {
  const res = await api.post('/api/users').send(validUser(overrides));
  if (res.status !== 201) throw new Error(`createUser fallita: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

/** Crea un intervallo tramite l'API e lo restituisce. */
export async function createInterval(api, body) {
  const res = await api.post('/api/intervals').send(body);
  if (res.status !== 201) throw new Error(`createInterval fallita: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

export async function getGoals(api) {
  return (await api.get('/api/goals')).body;
}
