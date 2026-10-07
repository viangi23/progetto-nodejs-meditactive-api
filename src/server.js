import { createApp } from './app.js';
import { config } from './config.js';
import { connectDatabase, disconnectDatabase } from './db.js';
import { seedGoals } from './seed/goals.js';

async function main() {
  await connectDatabase(config.mongoUri);
  const goals = await seedGoals(); // garantisce che gli obiettivi predefiniti esistano
  console.log(`Database connesso (${goals} obiettivi predefiniti disponibili)`);

  const server = createApp().listen(config.port, () => {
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

main().catch((error) => {
  console.error('Avvio non riuscito:', error.message);
  process.exit(1);
});
