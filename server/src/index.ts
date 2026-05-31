import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import * as Sentry from '@sentry/node';
import { gameRouter } from './routes/game.js';

dotenv.config();

if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    tracesSampleRate: 0.2,
    environment: process.env.NODE_ENV ?? 'development',
  });
}

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
      exposedHeaders: ['x-session-id'],
    })
  );
  app.use(express.json());
  app.use('/api', gameRouter);

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    Sentry.captureException(err);
    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}

const app = createApp();
const PORT = parseInt(process.env.PORT ?? '3001', 10);

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Wordle API running on http://localhost:${PORT}`);
  });
}

export default app;
