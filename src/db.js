import mongoose from 'mongoose';

// Difesa contro la NoSQL injection: nei filtri di Mongoose gli operatori ($ne, $gt, ...)
// provenienti dall'esterno vengono neutralizzati.
mongoose.set('sanitizeFilter', true);
mongoose.set('strictQuery', true);

export async function connectDatabase(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  return mongoose.connection;
}

export async function disconnectDatabase() {
  await mongoose.disconnect();
}
