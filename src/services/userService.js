import { Interval } from '../models/Interval.js';
import { User } from '../models/User.js';
import { HttpError } from '../utils/HttpError.js';

/** Regole e query degli utenti. */

const notFound = () => HttpError.notFound('Utente non trovato');

/** Una pagina di utenti, dal primo iscritto, con il totale. */
export async function listUsers({ page, limit }) {
  const [items, total] = await Promise.all([
    User.find().sort({ createdAt: 1, _id: 1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(),
  ]);
  return { items, total };
}

export async function getUser(id) {
  const user = await User.findById(id);
  if (!user) throw notFound();
  return user;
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
  const user = await User.findByIdAndDelete(id);
  if (!user) throw notFound();
  await Interval.deleteMany({ user: id });
}
