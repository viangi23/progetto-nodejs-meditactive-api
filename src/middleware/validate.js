/**
 * Valida richiesta con schemi Zod prima che arrivi al controller.
 * I dati VALIDATI e già convertiti (date vere, numeri veri) finiscono in `req.valid`:
 * i controller usano solo quelli, mai direttamente `req.body` o `req.query`.
 *
 *   router.post('/', validate({ body: createUserBody }), createUser);
 */
export function validate({ params, query, body } = {}) {
  return (req, _res, next) => {
    try {
      req.valid = {};
      if (params) req.valid.params = params.parse(req.params);
      if (query) req.valid.query = query.parse(req.query);
      if (body) req.valid.body = body.parse(req.body ?? {});
      next();
    } catch (error) {
      next(error); // ZodError: lo trasforma in una risposta 400 il gestore degli errori
    }
  };
}
