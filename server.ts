import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import apiRouter from './server/routes/index';
import webhooksRouter from './server/routes/webhooks';
import seedRouter from './server/routes/seed';
import { startHoldExpiryJob } from './server/jobs/holdExpiryJob';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Unauthenticated health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'EstatePro CRM Server',
      timestamp: new Date().toISOString(),
    });
  });

  // Unauthenticated Webhook and Dev simulation routes
  app.use('/api/webhooks', webhooksRouter);
  app.use('/api/dev', webhooksRouter);
  app.use('/api/dev', seedRouter);

  // Authenticated API router
  app.use('/api', apiRouter);

  // Start scheduled background jobs
  startHoldExpiryJob();

  // Serve SPA / Vite middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EstatePro CRM Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
