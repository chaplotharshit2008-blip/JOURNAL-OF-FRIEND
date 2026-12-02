import type { IncomingMessage, ServerResponse } from 'node:http';
import { isTelegramConfigured } from '../lib/journalService';

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

export default function handler(req: IncomingMessage, res: VercelResponse) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (req.method !== 'GET') {
    res.status(405).json({ ok: false, error: 'Method not allowed.' });
    return;
  }

  res.status(200).json({
    ok: true,
    telegramConfigured: isTelegramConfigured(),
  });
}
