import { Router } from 'express';
import {
  addGoalToInterval,
  createInterval,
  deleteInterval,
  getInterval,
  listIntervalGoals,
  listIntervals,
  removeGoalFromInterval,
  updateInterval,
} from '../controllers/intervalController.js';
import { validate } from '../middleware/validate.js';
import { idParams } from '../validators/common.js';
import {
  createIntervalBody,
  intervalGoalParams,
  listIntervalsQuery,
  patchIntervalBody,
  replaceIntervalBody,
} from '../validators/interval.js';

const router = Router();

router.get('/', validate({ query: listIntervalsQuery }), listIntervals);
router.post('/', validate({ body: createIntervalBody }), createInterval);
router.get('/:id', validate({ params: idParams }), getInterval);
router.put('/:id', validate({ params: idParams, body: replaceIntervalBody }), updateInterval);
router.patch('/:id', validate({ params: idParams, body: patchIntervalBody }), updateInterval);
router.delete('/:id', validate({ params: idParams }), deleteInterval);

// Associazione obiettivi ↔ intervallo
router.get('/:id/goals', validate({ params: idParams }), listIntervalGoals);
router.put('/:id/goals/:goalId', validate({ params: intervalGoalParams }), addGoalToInterval);
router.delete('/:id/goals/:goalId', validate({ params: intervalGoalParams }), removeGoalFromInterval);

export default router;
