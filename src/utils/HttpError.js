/** Errore con uno status HTTP: i controller lo lanciano e il gestore degli errori lo trasforma in JSON. */
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }

  static badRequest(message, details) { return new HttpError(400, message, details); }
  static notFound(message) { return new HttpError(404, message); }
  static conflict(message) { return new HttpError(409, message); }
}
