import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { HttpError } from '../utils/HttpError.js';

/** Risposta uniforme per le rotte inesistenti. */
export function notFound(req, _res, next) {
  next(HttpError.notFound(`Risorsa non trovata: ${req.method} ${req.path}`));
}

/**
 * Gestore centrale degli errori: ogni errore diventa una risposta JSON con lo status giusto
 *   { "error": { "status": 400, "message": "...", "details": [...] } }
 * Gli errori imprevisti (500) non rivelano mai dettagli interni al client.
 * Express riconosce un gestore di errori dai QUATTRO parametri: `_next` serve anche se non si usa.
 */
export function errorHandler(error, _req, res, _next) {
  const { status, message, details } = toHttpError(error);

  if (status >= 500) console.error(error);

  res.status(status).json({ error: { status, message, ...(details ? { details } : {}) } });
}

function toHttpError(error) {
  if (error instanceof HttpError) {
    return { status: error.status, message: error.message, details: error.details };
  }

  // Dati non validi secondo gli schemi Zod
  if (error instanceof ZodError) {
    return {
      status: 400,
      message: 'Dati non validi',
      details: error.issues.map((issue) => ({ field: issue.path.join('.') || '(richiesta)', message: issue.message })),
    };
  }

  // Dati non validi secondo gli schemi Mongoose
  if (error instanceof mongoose.Error.ValidationError) {
    return {
      status: 400,
      message: 'Dati non validi',
      details: Object.values(error.errors).map((e) => ({ field: e.path, message: e.message })),
    };
  }

  // Identificatore non convertibile in ObjectId
  if (error instanceof mongoose.Error.CastError) {
    return { status: 400, message: `Valore non valido per "${error.path}"` };
  }

  // Violazione di un indice univoco (email già usata)
  if (error?.code === 11000) {
    const field = Object.keys(error.keyPattern ?? {})[0];
    const messages = { email: 'Esiste già un utente con questa email', title: 'Esiste già un obiettivo con questo titolo' };
    return { status: 409, message: messages[field] ?? 'Esiste già una risorsa con gli stessi dati' };
  }

  // Indirizzo con una codifica non valida (es. /api/users/%). L'errore del router di Express ha status 400
  // ma non `expose`, quindi va riconosciuto a parte: altrimenti diventerebbe un 500.
  if (error instanceof URIError && error.status === 400) {
    return { status: 400, message: "L'indirizzo della richiesta non è codificato correttamente" };
  }

  // Errori dei middleware di Express (es. JSON malformato, corpo troppo grande)
  if (error?.status >= 400 && error.status < 500 && error.expose) {
    const message = error.type === 'entity.parse.failed' ? 'Il corpo della richiesta non è un JSON valido' : error.message;
    return { status: error.status, message };
  }

  return { status: 500, message: 'Errore interno del server' };
}
