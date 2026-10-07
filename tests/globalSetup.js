import { MongoMemoryServer } from 'mongodb-memory-server';

let mongod;

/** Avvia UN solo MongoDB temporaneo (in memoria) per tutti i test e ne passa l'indirizzo ai file di test. */
export async function setup(project) {
  mongod = await MongoMemoryServer.create();
  project.provide('mongoUri', mongod.getUri());
}

export async function teardown() {
  await mongod?.stop();
}
