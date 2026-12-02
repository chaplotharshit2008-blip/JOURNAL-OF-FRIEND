import type { IncomingMessage, ServerResponse } from 'node:http';
import { processJournalSubmission } from '../lib/journalService';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
  socket: IncomingMessage['socket'];
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (data: unknown) => void;
}

const MAX_BODY_BYTES = 150 * 1024;

function getClientIp(req: VercelRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return forwarded[0].split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

async function readRawBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('PAYLOAD_TOO_LARGE'));
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed.' });
    return;
  }

  const origin = req.headers.origin;
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (typeof origin === 'string' && host) {
    try {
      const originHost = new URL(origin).host;
      const expectedHost = Array.isArray(host) ? host[0] : host;
      if (originHost !== expectedHost) {
        res.status(403).json({ ok: false, error: 'Request origin is not permitted.' });
        return;
      }
    } catch {
      res.status(400).json({ ok: false, error: 'Invalid request origin.' });
      return;
    }
  }

  let parsedBody: Record<string, unknown> = {};
  if (req.body && typeof req.body === 'object') {
    parsedBody = req.body as Record<string, unknown>;
  } else if (typeof req.body === 'string') {
    try {
      parsedBody = JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      res.status(400).json({ ok: false, error: 'Invalid JSON request body.' });
      return;
    }
  } else {
    try {
      const raw = await readRawBody(req);
      if (raw.trim().length > 0) {
        parsedBody = JSON.parse(raw) as Record<string, unknown>;
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE') {
        res.status(413).json({ ok: false, error: 'Journal submission payload is too large.' });
        return;
      }
      res.status(400).json({ ok: false, error: 'Invalid JSON request body.' });
      return;
    }
  }

  const result = await processJournalSubmission(parsedBody, getClientIp(req));
  if (!result.ok) {
    res.status(result.status).json({
      ok: false,
      code: result.code,
      error: result.error,
    });
    return;
  }

  res.status(200).json(result);
}
