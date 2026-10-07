import mongoose from 'mongoose';
import { jsonPlugin } from '../utils/jsonPlugin.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Utente dell'app: email, nome e cognome. */
const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "L'email è obbligatoria"],
      trim: true,
      lowercase: true,
      unique: true, // indice univoco: due utenti non possono avere la stessa email
      match: [EMAIL_PATTERN, "L'email non è valida"],
    },
    name: { type: String, required: [true, 'Il nome è obbligatorio'], trim: true, maxlength: 80 },
    surname: { type: String, required: [true, 'Il cognome è obbligatorio'], trim: true, maxlength: 80 },
  },
  { timestamps: true },
);

userSchema.plugin(jsonPlugin);

export const User = mongoose.model('User', userSchema);
