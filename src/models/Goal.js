import mongoose from 'mongoose';
import { jsonPlugin } from '../utils/jsonPlugin.js';

export const GOAL_CATEGORIES = ['mindfulness', 'salute', 'crescita', 'ambiente', 'sociale'];

/**
 * Obiettivo PREDEFINITO: l'app propone un insieme fisso di obiettivi (vedi src/seed/goals.js)
 * e gli utenti li associano ai propri intervalli. Completarlo fa guadagnare monete virtuali.
 */
const goalSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, unique: true },
    description: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: GOAL_CATEGORIES },
    coins: { type: Number, required: true, min: 0 }, // monete virtuali guadagnate al completamento
  },
  { timestamps: true },
);

goalSchema.plugin(jsonPlugin);

export const Goal = mongoose.model('Goal', goalSchema);
