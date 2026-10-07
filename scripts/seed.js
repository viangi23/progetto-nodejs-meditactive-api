// Carica gli obiettivi predefiniti nel database:  npm run seed
import { config } from '../src/config.js';
import { connectDatabase, disconnectDatabase } from '../src/db.js';
import { seedGoals } from '../src/seed/goals.js';

try {
  await connectDatabase(config.mongoUri);
  console.log(`Obiettivi predefiniti nel database: ${await seedGoals()}`);
} catch (error) {
  console.error('Seed non riuscito:', error.message);
  process.exitCode = 1;
} finally {
  await disconnectDatabase();
}
