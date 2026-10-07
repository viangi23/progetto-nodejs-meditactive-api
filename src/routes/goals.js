import { Router } from 'express';
import { getGoal, listGoals } from '../controllers/goalController.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import { listGoalsQuery } from '../validators/goal.js';

const router = Router();

// Gli obiettivi sono predefiniti: l'API li espone in sola lettura.
router.get('/', validate({ query: listGoalsQuery }), listGoals);
router.get('/:id', validate({ params: idParams }), getGoal);

export default router;
