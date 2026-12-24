import { HttpError } from './HttpError.js';

/** Aspetta una query e restituisce il risultato; se non trova nulla lancia un 404 con `message`. */
export async function orNotFound(query, message) {
  const found = await query;
  if (!found) throw HttpError.notFound(message);
  return found;
}
