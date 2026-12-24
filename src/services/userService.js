import { Interval } from '../models/Interval.js';
import { User } from '../models/User.js';
import { orNotFound } from '../utils/orNotFound.js';
import { findPage } from '../utils/pages.js';

/** Regole e query degli utenti. */

const NOT_FOUND = 'Utente non trovato';

/** Una pagina di utenti, dal primo iscritto, con il totale. */
export function listUsers({ page, limit }) {
  return findPage(User.find().sort({ createdAt: 1, _id: 1 }), { page, limit });
}

export function getUser(id) {
  return orNotFound(User.findById(id), NOT_FOUND);
}

/** Per chi deve solo sapere se l'utente c'è: se manca lancia un 404. */
export async function assertUserExists(id) {
  await orNotFound(User.exists({ _id: id }), NOT_FOUND);
}

export function createUser(data) {
  return User.create(data);
}

/** Modifica i campi indicati. */
export async function updateUser(id, changes) {
  const user = await getUser(id);
  user.set(changes);
  return user.save(); // esegue le validazioni e controlla l'indice univoco dell'email
}

/** Elimina l'utente e i suoi intervalli, per non lasciarne di "orfani". */
export async function deleteUser(id) {
  await orNotFound(User.findByIdAndDelete(id), NOT_FOUND);
  await Interval.deleteMany({ user: id });
}
