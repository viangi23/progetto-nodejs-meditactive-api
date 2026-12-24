import * as userService from '../services/userService.js';
import { sendPage } from '../utils/pages.js';

/** GET /api/users — elenco paginato (header X-Total-Count con il totale). */
export async function listUsers(req, res) {
  sendPage(res, await userService.listUsers(req.valid.query));
}

/** POST /api/users — crea un utente: 201 Created + header Location. */
export async function createUser(req, res) {
  const user = await userService.createUser(req.valid.body);
  res.status(201).location(`/api/users/${user.id}`).json(user);
}

/** GET /api/users/:id */
export async function getUser(req, res) {
  res.json(await userService.getUser(req.valid.params.id));
}

/** PUT e PATCH /api/users/:id — la differenza tra i due la fa lo schema Zod della rotta. */
export async function updateUser(req, res) {
  res.json(await userService.updateUser(req.valid.params.id, req.valid.body));
}

/** DELETE /api/users/:id — elimina l'utente e i suoi intervalli: 204 No Content. */
export async function deleteUser(req, res) {
  await userService.deleteUser(req.valid.params.id);
  res.status(204).end();
}
