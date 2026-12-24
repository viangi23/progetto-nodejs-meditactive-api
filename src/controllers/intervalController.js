import * as intervalService from '../services/intervalService.js';

// Ogni controller fa solo tre passi: legge i dati validati, chiama il servizio, risponde.

/** GET /api/intervals — elenco con filtri e paginazione. */
export async function listIntervals(req, res) {
  const { items, total } = await intervalService.listIntervals(req.valid.query);
  res.set('X-Total-Count', String(total)).json(items);
}

/** GET /api/users/:id/intervals — intervalli di un utente, con gli stessi filtri. */
export async function listUserIntervals(req, res) {
  const { params, query } = req.valid;
  const { items, total } = await intervalService.listUserIntervals(params.id, query);
  res.set('X-Total-Count', String(total)).json(items);
}

/** POST /api/intervals */
export async function createInterval(req, res) {
  const interval = await intervalService.createInterval(req.valid.body);
  res.status(201).location(`/api/intervals/${interval.id}`).json(interval);
}

/** GET /api/intervals/:id */
export async function getInterval(req, res) {
  res.json(await intervalService.getInterval(req.valid.params.id));
}

/** PUT e PATCH /api/intervals/:id — la differenza tra i due la fa lo schema Zod della rotta. */
export async function updateInterval(req, res) {
  res.json(await intervalService.updateInterval(req.valid.params.id, req.valid.body));
}

/** DELETE /api/intervals/:id */
export async function deleteInterval(req, res) {
  await intervalService.deleteInterval(req.valid.params.id);
  res.status(204).end();
}

/** GET /api/intervals/:id/goals — obiettivi associati a un intervallo. */
export async function listIntervalGoals(req, res) {
  const { goals } = await intervalService.getInterval(req.valid.params.id);
  res.json(goals);
}

/** PUT /api/intervals/:id/goals/:goalId — associa un obiettivo a un intervallo (idempotente). */
export async function addGoalToInterval(req, res) {
  const { id, goalId } = req.valid.params;
  res.json(await intervalService.addGoal(id, goalId));
}

/** DELETE /api/intervals/:id/goals/:goalId — rimuove l'associazione. */
export async function removeGoalFromInterval(req, res) {
  const { id, goalId } = req.valid.params;
  await intervalService.removeGoal(id, goalId);
  res.status(204).end();
}
