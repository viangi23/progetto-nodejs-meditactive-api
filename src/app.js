import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import goalsRouter from './routes/goals.js';
import intervalsRouter from './routes/intervals.js';
import usersRouter from './routes/users.js';

/**
 * Crea l'applicazione Express. È separata da `server.js` (che apre la porta e il database)
 * così nei test si può usare l'app senza avviare un vero server.
 */
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet()); // header di sicurezza HTTP
  app.use(express.json({ limit: '10kb' })); // corpo JSON, con un limite di dimensione

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  app.use('/api/users', usersRouter);
  app.use('/api/goals', goalsRouter);
  app.use('/api/intervals', intervalsRouter);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
