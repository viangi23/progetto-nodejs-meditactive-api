import { createApp } from './app.js';
import { config } from './config.js';
import { connectDatabase, disconnectDatabase } from './db.js';
import { seedGoals } from './seed/goals.js';

async function main() {
  await connectDatabase(config.mongoUri);
  const goals = await seedGoals(); // garantisce che gli obiettivi predefiniti esistano
  console.log(`Database connesso (${goals} obiettivi predefiniti disponibili)`);

  // In Express 5 questa funzione viene chiamata anche se il server NON parte (es. porta occupata):
  // in quel caso riceve l'errore, e il processo va chiuso invece di restare aperto senza servire nessuno.
  const server = createApp().listen(config.port, (error) => {
    if (error) {
      exitWithError(error);
      return;
    }
    console.log(`MeditActive API in ascolto su http://localhost:${config.port}`);
  });

  // Chiusura ordinata (Ctrl+C o stop del servizio)
  const shutdown = async (signal) => {
    console.log(`\n${signal} ricevuto: chiudo il server...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

/** Avvio fallito: lo scrive nel log e chiude il processo con un codice di errore. */
function exitWithError(error) {
  const reason = error.code === 'EADDRINUSE' ? `la porta ${config.port} è già in uso` : error.message;
  console.error('Avvio non riuscito:', reason);
  process.exit(1);
}

main().catch(exitWithError);
