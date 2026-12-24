import { Goal } from '../models/Goal.js';
import { HttpError } from '../utils/HttpError.js';

/** Query degli obiettivi predefiniti (in sola lettura). */

/** Una pagina di obiettivi, tutti o di una sola categoria, con il totale. */
export async function listGoals({ category, page, limit }) {
  const filter = category ? { category } : {};
  const [items, total] = await Promise.all([
    Goal.find(filter).sort({ category: 1, title: 1 }).skip((page - 1) * limit).limit(limit),
    Goal.countDocuments(filter),
  ]);
  return { items, total };
}

export async function getGoal(id) {
  const goal = await Goal.findById(id);
  if (!goal) throw HttpError.notFound('Obiettivo non trovato');
  return goal;
}
