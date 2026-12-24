import * as goalService from '../services/goalService.js';

/** GET /api/goals — elenco degli obiettivi predefiniti (filtro opzionale ?category=). */
export async function listGoals(req, res) {
  const { items, total } = await goalService.listGoals(req.valid.query);
  res.set('X-Total-Count', String(total)).json(items);
}

/** GET /api/goals/:id */
export async function getGoal(req, res) {
  res.json(await goalService.getGoal(req.valid.params.id));
}
