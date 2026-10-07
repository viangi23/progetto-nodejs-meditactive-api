// Avvia le API con un MongoDB TEMPORANEO in memoria: utile per provarle senza installare MongoDB.
//   npm run start:demo        (i dati si perdono quando fermi il processo)
import { MongoMemoryServer } from 'mongodb-memory-server';

const mongod = await MongoMemoryServer.create();
process.env.MONGODB_URI = `${mongod.getUri()}meditactive`;
console.log(`MongoDB temporaneo avviato: ${process.env.MONGODB_URI}`);

const stop = async () => {
  await mongod.stop();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

await import('../src/server.js');
