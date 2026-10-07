/**
 * Plugin Mongoose: nelle risposte JSON `_id` diventa `id` e sparisce `__v`,
 * così l'API non espone dettagli interni del database.
 */
export function jsonPlugin(schema) {
  schema.set('versionKey', false);
  schema.set('toJSON', {
    virtuals: false,
    transform(_doc, ret) {
      ret.id = ret._id.toString();
      delete ret._id;
      return ret;
    },
  });
}
