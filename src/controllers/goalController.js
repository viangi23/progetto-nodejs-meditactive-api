import { Goal } from '../models/Goal.js';
import { HttpError } from '../utils/HttpError.js';

/** GET /api/goals — elenco degli obiettivi predefiniti (filtro opzionale ?category=). */
export async function listGoals(req, res) {
  const { category, page, limit } = req.valid.query;
  const filter = category ? { category } : {};
  const [goals, total] = await Promise.all([
    Goal.find(filter).sort({ category: 1, title: 1 }).skip((page - 1) * limit).limit(limit),
    Goal.countDocuments(filter),
  ]);
  res.set('X-Total-Count', String(total)).json(goals);
}

/** GET /api/goals/:id */
export async function getGoal(req, res) {
  const goal = await Goal.findById(req.valid.params.id);
  if (!goal) throw HttpError.notFound('Obiettivo non trovato');
  res.json(goal);
}
