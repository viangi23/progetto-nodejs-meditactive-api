import { Goal } from '../models/Goal.js';
import { orNotFound } from '../utils/orNotFound.js';
import { findPage } from '../utils/pages.js';

/** Query degli obiettivi predefiniti (in sola lettura). */

/** Una pagina di obiettivi, tutti o di una sola categoria, con il totale. */
export function listGoals({ category, page, limit }) {
  const filter = category ? { category } : {};
  return findPage(Goal.find(filter).sort({ category: 1, title: 1 }), { page, limit });
}

export function getGoal(id) {
  return orNotFound(Goal.findById(id), 'Obiettivo non trovato');
}
