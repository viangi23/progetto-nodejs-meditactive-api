import { z } from 'zod';
import { GOAL_CATEGORIES } from '../models/Goal.js';
import { pagination } from './common.js';

export const listGoalsQuery = z.strictObject({
  category: z.enum(GOAL_CATEGORIES).optional(),
  ...pagination,
});
