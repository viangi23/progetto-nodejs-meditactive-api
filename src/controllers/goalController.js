import * as goalService from '../services/goalService.js';
import { sendPage } from '../utils/pages.js';

/** GET /api/goals — elenco degli obiettivi predefiniti (filtro opzionale ?category=). */
export async function listGoals(req, res) {
  sendPage(res, await goalService.listGoals(req.valid.query));
}

/** GET /api/goals/:id */
export async function getGoal(req, res) {
  res.json(await goalService.getGoal(req.valid.params.id));
}
