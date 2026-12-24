import mongoose from 'mongoose';
import { EMAIL_PATTERN, LIMITS, MESSAGES } from '../constants.js';
import { jsonPlugin } from '../utils/jsonPlugin.js';

/** Utente dell'app: email, nome e cognome. */
const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, "L'email è obbligatoria"],
      trim: true,
      lowercase: true,
      unique: true, // indice univoco: due utenti non possono avere la stessa email
      match: [EMAIL_PATTERN, MESSAGES.emailInvalid],
      maxlength: [LIMITS.emailLength, MESSAGES.emailTooLong],
    },
    name: {
      type: String,
      required: [true, MESSAGES.nameRequired],
      trim: true,
      maxlength: [LIMITS.nameLength, MESSAGES.nameTooLong],
    },
    surname: {
      type: String,
      required: [true, MESSAGES.surnameRequired],
      trim: true,
      maxlength: [LIMITS.nameLength, MESSAGES.surnameTooLong],
    },
  },
  { timestamps: true },
);

userSchema.plugin(jsonPlugin);

export const User = mongoose.model('User', userSchema);
