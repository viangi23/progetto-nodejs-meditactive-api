import { Router } from 'express';
import { User } from '../models/User.js';
import { HttpError } from '../utils/HttpError.js';
import { createUser, deleteUser, getUser, listUsers, patchUser, replaceUser } from '../controllers/userController.js';
import { listIntervals } from '../controllers/intervalController.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import { createUserBody, listUsersQuery, patchUserBody, replaceUserBody } from '../validators/user.js';
import { listIntervalsQuery } from '../validators/interval.js';

const router = Router();

router.get('/', validate({ query: listUsersQuery }), listUsers);
router.post('/', validate({ body: createUserBody }), createUser);
router.get('/:id', validate({ params: idParams }), getUser);
router.put('/:id', validate({ params: idParams, body: replaceUserBody }), replaceUser);
router.patch('/:id', validate({ params: idParams, body: patchUserBody }), patchUser);
router.delete('/:id', validate({ params: idParams }), deleteUser);

// Risorsa annidata: gli intervalli di un utente (/api/users/:id/intervals?goals=...&startDate=...)
router.get(
  '/:id/intervals',
  validate({ params: idParams, query: listIntervalsQuery.omit({ user: true }) }),
  async (req, res, next) => {
    // Utente inesistente: 404, non una lista vuota (che farebbe pensare a un utente senza intervalli)
    if (!(await User.exists({ _id: req.valid.params.id }))) throw HttpError.notFound('Utente non trovato');
    req.valid.query = { ...req.valid.query, user: req.valid.params.id };
    return listIntervals(req, res, next);
  },
);

export default router;
