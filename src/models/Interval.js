import mongoose from 'mongoose';
import { LIMITS, MESSAGES } from '../constants.js';
import { jsonPlugin } from '../utils/jsonPlugin.js';

/**
 * Intervallo di obiettivi: un periodo (giornaliero, mensile, annuale...) che appartiene
 * a un utente e contiene un insieme di obiettivi da raggiungere.
 *
 * Relazioni:  User 1 ──< Interval >──< Goal
 */
const intervalSchema = new mongoose.Schema(
  {
    startDate: { type: Date, required: [true, 'La data di inizio è obbligatoria'], index: true },
    endDate: { type: Date, required: [true, 'La data di fine è obbligatoria'], index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: [true, "L'utente è obbligatorio"], index: true },
    goals: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Goal' }],
      validate: [(goals) => goals.length <= LIMITS.goalsPerInterval, MESSAGES.tooManyGoals],
    },
  },
  { timestamps: true },
);

// Regola tra due campi: la fine non può precedere l'inizio. Va controllata sul documento intero
// (non sul singolo campo) perché basta modificare SOLO la data di inizio per violarla.
intervalSchema.pre('validate', function checkDates() {
  if (this.startDate && this.endDate && this.endDate < this.startDate) {
    this.invalidate('endDate', MESSAGES.endBeforeStart, this.endDate);
  }
});

intervalSchema.index({ goals: 1 });
intervalSchema.plugin(jsonPlugin);

export const Interval = mongoose.model('Interval', intervalSchema);
