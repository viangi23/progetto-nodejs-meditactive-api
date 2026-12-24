import mongoose from 'mongoose';
import { Goal } from '../models/Goal.js';
import { Interval } from '../models/Interval.js';
import { User } from '../models/User.js';
import { HttpError } from '../utils/HttpError.js';
import { orNotFound } from '../utils/orNotFound.js';
import { findPage } from '../utils/pages.js';
import { getGoal } from './goalService.js';
import { assertUserExists } from './userService.js';

/**
 * Regole e query degli intervalli. Qui non si parla di richieste e risposte HTTP: si ricevono dati
 * già validati e si restituiscono documenti. Se qualcosa non va si lancia un HttpError.
 */

const NOT_FOUND = 'Intervallo non trovato';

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

/** Una pagina di intervalli che rispettano i filtri, con il totale. */
export function listIntervals({ page, limit, ...params }) {
  const query = Interval.find(buildIntervalFilter(params)).sort({ startDate: 1, _id: 1 }).populate('goals');
  return findPage(query, { page, limit });
}

/** Come `listIntervals`, ma per un solo utente. Se l'utente non esiste è un 404: una lista vuota farebbe pensare che non abbia intervalli. */
export async function listUserIntervals(userId, query) {
  await assertUserExists(userId);
  return listIntervals({ ...query, user: userId });
}

export function getInterval(id) {
  return orNotFound(findWithGoals(id), NOT_FOUND);
}

export async function createInterval(data) {
  await assertReferencesExist(data);
  const created = await Interval.create(data);
  return findWithGoals(created.id);
}

/** Modifica i campi indicati: la validazione delle date tiene conto dei valori già salvati. */
export async function updateInterval(id, changes) {
  const interval = await orNotFound(Interval.findById(id), NOT_FOUND);

  await assertReferencesExist(changes);
  interval.set(changes);
  await interval.save(); // lo schema ricontrolla che la fine non preceda l'inizio

  return findWithGoals(id);
}

export async function deleteInterval(id) {
  await orNotFound(Interval.findByIdAndDelete(id), NOT_FOUND);
}

/** Associa un obiettivo a un intervallo. È idempotente: ripeterla non crea duplicati ($addToSet). */
export async function addGoal(id, goalId) {
  await getGoal(goalId); // se l'obiettivo non esiste è già un 404
  const update = Interval.findByIdAndUpdate(id, { $addToSet: { goals: goalId } }, { returnDocument: 'after' }).populate('goals');
  return orNotFound(update, NOT_FOUND);
}

/** Toglie un obiettivo da un intervallo; se non era associato è un errore, non un successo silenzioso. */
export async function removeGoal(id, goalId) {
  const interval = await orNotFound(Interval.findById(id), NOT_FOUND);

  const isAssociated = interval.goals.some((goal) => goal.toString() === goalId);
  if (!isAssociated) throw HttpError.notFound('Questo obiettivo non è associato all\'intervallo');

  await Interval.updateOne({ _id: id }, { $pull: { goals: goalId } });
}
