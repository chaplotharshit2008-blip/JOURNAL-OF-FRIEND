import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isTelegramConfigured, processJournalSubmission } from './lib/journalService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Baseline security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(express.json({ limit: '150kb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      ok: true,
      telegramConfigured: isTelegramConfigured(),
    });
  });

  app.post(['/api/submit', '/api/journal'], async (req, res) => {
    // Reject cross-origin writes if an explicit mismatched Origin header is sent
    const origin = req.headers.origin;
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        const expectedHost = Array.isArray(host) ? host[0] : host;
        if (originHost !== expectedHost) {
          res.status(403).json({
            ok: false,
            error: 'Request origin is not permitted.',
          });
          return;
        }
      } catch {
        res.status(400).json({
          ok: false,
          error: 'Invalid request origin.',
        });
        return;
      }
    }

    const result = await processJournalSubmission(req.body ?? {}, getClientIp(req));
    if (!result.ok) {
      res.status(result.status).json({
        ok: false,
        code: result.code,
        error: result.error,
      });
      return;
    }

    res.status(200).json(result);
  });

  app.all(['/api/submit', '/api/journal'], (_req, res) => {
    res.status(405).json({ ok: false, error: 'Method not allowed.' });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Chanchal Journal server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
