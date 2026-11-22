import 'dotenv/config';
import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { connectDB } from './db';
import routes from './routes';

export function createApp(): Express {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '12mb' }));

  // Middleware ensuring DB connection before executing routes
  app.use(async (_req: Request, _res: Response, next: NextFunction) => {
    try {
      await connectDB();
      next();
    } catch (err) {
      next(err);
    }
  });

  app.get('/', (_req: Request, res: Response) => {
    res.json({ message: 'SiteFlow Backend API is running' });
  });

  app.use('/api', routes);
  app.use(routes);

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint not found' });
  });

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    // eslint-disable-next-line no-console
    console.error('[error]', err.message);
    res.status(500).json({ error: err.message || 'Internal server error' });
  });

  return app;
}

const app = createApp();

if (process.env.NODE_ENV !== 'production' || !process.env.VERCEL) {
  const port = Number(process.env.PORT) || 4000;
  app.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`[server] SiteFlow API listening on :${port}`);
    void connectDB().catch((err) => {
      // eslint-disable-next-line no-console
      console.error('[db] Initial connection error:', err.message);
    });
  });
}

export default app;
