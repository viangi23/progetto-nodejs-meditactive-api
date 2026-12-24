/**
 * Paginazione, scritta una volta per tutti gli elenchi:
 * il servizio usa `findPage` per leggere i dati, il controller usa `sendPage` per rispondere.
 */

/** Esegue `query` (una find di Mongoose) solo per la pagina richiesta e conta tutti i risultati. */
export async function findPage(query, { page, limit }) {
  const [total, items] = await Promise.all([
    query.model.countDocuments(query.getFilter()),
    query.skip((page - 1) * limit).limit(limit),
  ]);
  return { items, total };
}

/** Risponde con gli elementi della pagina e il totale nell'header X-Total-Count. */
export function sendPage(res, { items, total }) {
  res.set('X-Total-Count', String(total)).json(items);
}
