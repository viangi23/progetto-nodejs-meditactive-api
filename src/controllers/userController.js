import { Interval } from '../models/Interval.js';
import { User } from '../models/User.js';
import { HttpError } from '../utils/HttpError.js';

const notFound = () => HttpError.notFound('Utente non trovato');

/** GET /api/users — elenco paginato (header X-Total-Count con il totale). */
export async function listUsers(req, res) {
  const { page, limit } = req.valid.query;
  const [users, total] = await Promise.all([
    User.find().sort({ createdAt: 1, _id: 1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(),
  ]);
  res.set('X-Total-Count', String(total)).json(users);
}

/** POST /api/users — crea un utente: 201 Created + header Location. */
export async function createUser(req, res) {
  const user = await User.create(req.valid.body);
  res.status(201).location(`/api/users/${user.id}`).json(user);
}

/** GET /api/users/:id */
export async function getUser(req, res) {
  const user = await User.findById(req.valid.params.id);
  if (!user) throw notFound();
  res.json(user);
}

/** PUT /api/users/:id — sostituisce email, nome e cognome. */
export async function replaceUser(req, res) {
  const user = await User.findById(req.valid.params.id);
  if (!user) throw notFound();
  user.set(req.valid.body);
  await user.save(); // esegue le validazioni e l'indice univoco dell'email
  res.json(user);
}

/** PATCH /api/users/:id — modifica solo i campi indicati. */
export async function patchUser(req, res) {
  const user = await User.findById(req.valid.params.id);
  if (!user) throw notFound();
  user.set(req.valid.body);
  await user.save();
  res.json(user);
}

/** DELETE /api/users/:id — elimina l'utente e i suoi intervalli: 204 No Content. */
export async function deleteUser(req, res) {
  const { id } = req.valid.params;
  const user = await User.findByIdAndDelete(id);
  if (!user) throw notFound();
  await Interval.deleteMany({ user: id }); // niente intervalli "orfani"
  res.status(204).end();
}
