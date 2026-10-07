import mongoose from 'mongoose';
import { Goal } from '../models/Goal.js';
import { Interval } from '../models/Interval.js';
import { User } from '../models/User.js';
import { HttpError } from '../utils/HttpError.js';

const notFound = () => HttpError.notFound('Intervallo non trovato');

/** Carica un intervallo con gli obiettivi "espansi" (oggetti completi invece dei soli id). */
const findWithGoals = (id) => Interval.findById(id).populate('goals');

/** Controlla che l'utente e gli obiettivi indicati esistano davvero. */
async function assertReferencesExist({ user, goals }) {
  if (user && !(await User.exists({ _id: user }))) {
    throw HttpError.badRequest('Utente non trovato', [{ field: 'user', message: 'Nessun utente con questo id' }]);
  }
  if (goals?.length) {
    // `trusted`: l'operatore $in è scritto da noi (gli id sono già validati), non arriva dall'esterno
    const found = await Goal.countDocuments({ _id: mongoose.trusted({ $in: goals }) });
    if (found !== goals.length) {
      throw HttpError.badRequest('Obiettivo non trovato', [{ field: 'goals', message: 'Almeno un obiettivo non esiste' }]);
    }
  }
}

/**
 * Costruisce il filtro MongoDB dai parametri (già validati) dell'URL.
 *   ?user=<id>                 intervalli di un utente
 *   ?goals=<id>,<id>&match=all intervalli che includono TUTTI gli obiettivi (match=any: almeno uno)
 *   ?startDate=2026-10-01      intervalli che iniziano dal giorno indicato in poi
 *   ?endDate=2026-10-31        intervalli che finiscono entro il giorno indicato
 *
 * Nota: con `sanitizeFilter` attivo gli operatori ($gte, $in...) scritti da noi vanno marcati
 * con `mongoose.trusted`, altrimenti verrebbero neutralizzati come se arrivassero dall'esterno.
 */
export function buildIntervalFilter({ user, goals, match, startDate, endDate }) {
  const filter = {};
  if (user) filter.user = user;
  if (startDate) filter.startDate = mongoose.trusted({ $gte: startDate });
  if (endDate) filter.endDate = mongoose.trusted({ $lte: endDate });
  if (goals?.length) {
    filter.goals = mongoose.trusted(match === 'any' ? { $in: goals } : { $all: goals });
  }
  return filter;
}

/** GET /api/intervals — elenco con filtri e paginazione. */
export async function listIntervals(req, res) {
  const { page, limit, ...params } = req.valid.query;
  const filter = buildIntervalFilter(params);

  const [intervals, total] = await Promise.all([
    Interval.find(filter).sort({ startDate: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).populate('goals'),
    Interval.countDocuments(filter),
  ]);
  res.set('X-Total-Count', String(total)).json(intervals);
}

/** POST /api/intervals */
export async function createInterval(req, res) {
  await assertReferencesExist(req.valid.body);
  const created = await Interval.create(req.valid.body);
  const interval = await findWithGoals(created.id);
  res.status(201).location(`/api/intervals/${interval.id}`).json(interval);
}

/** GET /api/intervals/:id */
export async function getInterval(req, res) {
  const interval = await findWithGoals(req.valid.params.id);
  if (!interval) throw notFound();
  res.json(interval);
}

/** PUT e PATCH /api/intervals/:id — la validazione delle date tiene conto dei valori già salvati. */
export async function updateInterval(req, res) {
  const interval = await Interval.findById(req.valid.params.id);
  if (!interval) throw notFound();

  await assertReferencesExist(req.valid.body);
  interval.set(req.valid.body);
  await interval.save(); // lo schema ricontrolla che la fine non preceda l'inizio

  res.json(await findWithGoals(interval.id));
}

/** DELETE /api/intervals/:id */
export async function deleteInterval(req, res) {
  const interval = await Interval.findByIdAndDelete(req.valid.params.id);
  if (!interval) throw notFound();
  res.status(204).end();
}

/** GET /api/intervals/:id/goals — obiettivi associati a un intervallo. */
export async function listIntervalGoals(req, res) {
  const interval = await findWithGoals(req.valid.params.id);
  if (!interval) throw notFound();
  res.json(interval.goals);
}

/**
 * PUT /api/intervals/:id/goals/:goalId — associa un obiettivo a un intervallo.
 * È idempotente: ripeterla non crea duplicati ($addToSet).
 */
export async function addGoalToInterval(req, res) {
  const { id, goalId } = req.valid.params;
  if (!(await Goal.exists({ _id: goalId }))) throw HttpError.notFound('Obiettivo non trovato');

  const updated = await Interval.findByIdAndUpdate(id, { $addToSet: { goals: goalId } }, { returnDocument: 'after' }).populate('goals');
  if (!updated) throw notFound();
  res.json(updated);
}

/** DELETE /api/intervals/:id/goals/:goalId — rimuove l'associazione. */
export async function removeGoalFromInterval(req, res) {
  const { id, goalId } = req.valid.params;
  const interval = await Interval.findById(id);
  if (!interval) throw notFound();

  const isAssociated = interval.goals.some((goal) => goal.toString() === goalId);
  if (!isAssociated) throw HttpError.notFound('Questo obiettivo non è associato all\'intervallo');

  await Interval.updateOne({ _id: id }, { $pull: { goals: goalId } });
  res.status(204).end();
}
