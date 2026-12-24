import * as userService from '../services/userService.js';

/** GET /api/users — elenco paginato (header X-Total-Count con il totale). */
export async function listUsers(req, res) {
  const { items, total } = await userService.listUsers(req.valid.query);
  res.set('X-Total-Count', String(total)).json(items);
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

/** PUT /api/users/:id — sostituisce email, nome e cognome. */
export async function replaceUser(req, res) {
  res.json(await userService.updateUser(req.valid.params.id, req.valid.body));
}

/** PATCH /api/users/:id — modifica solo i campi indicati. */
export async function patchUser(req, res) {
  res.json(await userService.updateUser(req.valid.params.id, req.valid.body));
}

/** DELETE /api/users/:id — elimina l'utente e i suoi intervalli: 204 No Content. */
export async function deleteUser(req, res) {
  await userService.deleteUser(req.valid.params.id);
  res.status(204).end();
}
