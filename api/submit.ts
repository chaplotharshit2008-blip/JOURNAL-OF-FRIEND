import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

type MoodValue = 'VERY_GOOD' | 'GOOD' | 'BAD';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
  headers: Record<string, string | string[] | undefined>;
  socket: IncomingMessage['socket'];
}

interface JournalDeliverySuccess {
  ok: true;
  partsSent: number;
  date: string;
  time: string;
  moodLabel: string;
  alreadyDelivered?: boolean;
}

const MOOD_LABELS: Record<MoodValue, string> = {
  VERY_GOOD: 'VERY GOOD',
  GOOD: 'GOOD',
  BAD: 'BAD',
};

const MAX_BODY_BYTES = 150 * 1024;
const MAX_TELEGRAM_CHARS = 3800;
const MAX_ENTRY_CHARS = 100_000;
const MAX_TITLE_CHARS = 200;
const SUBMISSION_TTL_MS = 15 * 60 * 1000;
const CONTENT_DEDUP_WINDOW_MS = 30 * 1000;

interface SubmissionRecord {
  status: 'in_flight' | 'sent';
  createdAt: number;
  result?: JournalDeliverySuccess;
}

const submissionStore = new Map<string, SubmissionRecord>();
const recentContentHashes = new Map<string, { createdAt: number; result: JournalDeliverySuccess }>();
const ipMinuteWindow = new Map<string, number[]>();
const ipHourWindow = new Map<string, number[]>();

function sendJson(res: ServerResponse, statusCode: number, data: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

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

function pruneStores(now: number): void {
  for (const [id, rec] of submissionStore.entries()) {
    if (now - rec.createdAt > SUBMISSION_TTL_MS) {
      submissionStore.delete(id);
    }
  }
  for (const [hash, rec] of recentContentHashes.entries()) {
    if (now - rec.createdAt > CONTENT_DEDUP_WINDOW_MS) {
      recentContentHashes.delete(hash);
    }
  }
  for (const [ip, timestamps] of ipMinuteWindow.entries()) {
    const filtered = timestamps.filter((t) => now - t < 60_000);
    if (filtered.length === 0) ipMinuteWindow.delete(ip);
    else ipMinuteWindow.set(ip, filtered);
  }
  for (const [ip, timestamps] of ipHourWindow.entries()) {
    const filtered = timestamps.filter((t) => now - t < 3_600_000);
    if (filtered.length === 0) ipHourWindow.delete(ip);
    else ipHourWindow.set(ip, filtered);
  }
}

function checkRateLimit(clientIp: string, now: number): boolean {
  const minList = (ipMinuteWindow.get(clientIp) || []).filter((t) => now - t < 60_000);
  const hourList = (ipHourWindow.get(clientIp) || []).filter((t) => now - t < 3_600_000);

  if (minList.length >= 10 || hourList.length >= 40) {
    return false;
  }

  minList.push(now);
  hourList.push(now);
  ipMinuteWindow.set(clientIp, minList);
  ipHourWindow.set(clientIp, hourList);
  return true;
}

function formatKolkataDateTime(date: Date = new Date()): { date: string; time: string } {
  const dateFormatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const timeFormatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  return {
    date: dateFormatter.format(date),
    time: `${timeFormatter.format(date).toUpperCase()} IST`,
  };
}

function isHighSurrogate(codeUnit: number): boolean {
  return codeUnit >= 0xd800 && codeUnit <= 0xdbff;
}

function safeSliceEnd(text: string, start: number, maxLen: number): number {
  let end = Math.min(start + maxLen, text.length);
  if (end >= text.length) return text.length;

  if (end > start && isHighSurrogate(text.charCodeAt(end - 1))) {
    end -= 1;
  }

  const slice = text.slice(start, end);
  const minAcceptable = Math.floor(maxLen * 0.55);

  const paraIdx = slice.lastIndexOf('\n\n');
  if (paraIdx >= minAcceptable) return start + paraIdx + 2;

  const lineIdx = slice.lastIndexOf('\n');
  if (lineIdx >= minAcceptable) return start + lineIdx + 1;

  const spaceIdx = slice.lastIndexOf(' ');
  if (spaceIdx >= minAcceptable) return start + spaceIdx + 1;

  return end;
}

function splitTextIntoChunks(text: string, firstChunkMax: number, nextChunkMax: number): string[] {
  const chunks: string[] = [];
  let cursor = 0;

  while (cursor < text.length) {
    const limit = chunks.length === 0 ? firstChunkMax : nextChunkMax;
    const nextCursor = safeSliceEnd(text, cursor, Math.max(200, limit));
    const chunk = text.slice(cursor, nextCursor).trimEnd();
    if (chunk.length > 0) {
      chunks.push(chunk);
    }
    cursor = nextCursor;
    while (cursor < text.length && text[cursor] === ' ' && chunks.length > 0) {
      cursor += 1;
    }
  }

  return chunks;
}

function buildTelegramMessages(params: {
  moodLabel: string;
  date: string;
  time: string;
  title: string;
  entry: string;
}): string[] {
  const { moodLabel, date, time, title, entry } = params;
  const divider = '━━━━━━━━━━━━━━━━━━';
  const titleBlock = title ? `\n📝 Journal Title:\n${title}\n` : '';

  const singleHeader =
    `${divider}\n\n` +
    `💌 NEW JOURNAL ENTRY\n\n` +
    `👤 From: CHANCHAL\n\n` +
    `📅 Date: ${date}\n\n` +
    `🕒 Time: ${time}\n\n` +
    `💭 Today's Mood: ${moodLabel}\n` +
    `${titleBlock}\n` +
    `📖 HER DAY:\n\n`;

  const singleFooter = `\n\n${divider}`;
  const fullSingle = `${singleHeader}${entry}${singleFooter}`;

  if (fullSingle.length <= MAX_TELEGRAM_CHARS) {
    return [fullSingle];
  }

  const part1HeaderReserve = singleHeader.length + 32;
  const continuationHeaderSample =
    `${divider}\n\n` +
    `💌 JOURNAL ENTRY (Part 99 of 99)\n\n` +
    `👤 From: CHANCHAL · 📅 ${date} · 🕒 ${time}\n\n` +
    `📖 HER DAY (continued):\n\n`;

  const firstMax = MAX_TELEGRAM_CHARS - part1HeaderReserve - singleFooter.length;
  const nextMax = MAX_TELEGRAM_CHARS - continuationHeaderSample.length - singleFooter.length;
  const chunks = splitTextIntoChunks(entry, firstMax, nextMax);
  const totalParts = chunks.length;

  return chunks.map((chunk, index) => {
    const partNum = index + 1;
    if (index === 0) {
      return (
        `${divider}\n\n` +
        `💌 NEW JOURNAL ENTRY (Part 1 of ${totalParts})\n\n` +
        `👤 From: CHANCHAL\n\n` +
        `📅 Date: ${date}\n\n` +
        `🕒 Time: ${time}\n\n` +
        `💭 Today's Mood: ${moodLabel}\n` +
        `${titleBlock}\n` +
        `📖 HER DAY:\n\n` +
        `${chunk}${singleFooter}`
      );
    }

    return (
      `${divider}\n\n` +
      `💌 JOURNAL ENTRY (Part ${partNum} of ${totalParts})\n\n` +
      `👤 From: CHANCHAL · 📅 ${date} · 🕒 ${time}\n\n` +
      `📖 HER DAY (continued):\n\n` +
      `${chunk}${singleFooter}`
    );
  });
}

async function sendSingleTelegramMessage(
  botToken: string,
  chatId: string,
  text: string
): Promise<{ ok: true } | { ok: false; status: number; description: string }> {
  const endpoint = `https://api.telegram.org/bot${botToken}/sendMessage`;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(15_000),
    });

    const data = (await response.json().catch(() => null)) as
      | { ok?: boolean; description?: string; error_code?: number }
      | null;

    if (!response.ok || !data?.ok) {
      return {
        ok: false,
        status: response.status || 502,
        description: data?.description || `Telegram HTTP ${response.status}`,
      };
    }

    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';
    return {
      ok: false,
      status: 504,
      description: message.includes('Timeout')
        ? 'Telegram API request timed out after 15s.'
        : `Network error contacting Telegram: ${message}`,
    };
  }
}

export default async function handler(req: VercelRequest, res: ServerResponse) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  try {
    if (req.method !== 'POST') {
      console.warn(`[api/submit] Rejected non-POST request: method=${req.method}`);
      sendJson(res, 405, { ok: false, error: 'Method not allowed.' });
      return;
    }

    const origin = req.headers.origin;
    const rawHost = req.headers['x-forwarded-host'] || req.headers.host;
    if (typeof origin === 'string' && rawHost) {
      try {
        const originHost = new URL(origin).host;
        const firstHost = (Array.isArray(rawHost) ? rawHost[0] : rawHost).split(',')[0].trim();
        if (originHost !== firstHost) {
          console.warn(
            `[api/submit] Origin mismatch blocked: originHost=${originHost} expectedHost=${firstHost}`
          );
          sendJson(res, 403, { ok: false, error: 'Request origin is not permitted.' });
          return;
        }
      } catch {
        console.warn('[api/submit] Malformed Origin header received.');
        sendJson(res, 400, { ok: false, error: 'Invalid request origin.' });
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
        console.warn('[api/submit] Failed to parse string request body as JSON.');
        sendJson(res, 400, { ok: false, error: 'Invalid JSON request body.' });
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
          console.warn('[api/submit] Request body exceeded 150KB limit.');
          sendJson(res, 413, { ok: false, error: 'Journal submission payload is too large.' });
          return;
        }
        console.warn('[api/submit] Failed to read/parse raw JSON request body.');
        sendJson(res, 400, { ok: false, error: 'Invalid JSON request body.' });
        return;
      }
    }

    const now = Date.now();
    pruneStores(now);

    const clientIp = getClientIp(req);
    if (!checkRateLimit(clientIp, now)) {
      console.warn('[api/submit] Rate limit exceeded for request.');
      sendJson(res, 429, {
        ok: false,
        code: 'RATE_LIMITED',
        error: "You've sent several entries very quickly. Please take a breath and try again in a minute.",
      });
      return;
    }

    const { mood, title, entry, clientSubmissionId } = parsedBody;

    if (mood !== 'VERY_GOOD' && mood !== 'GOOD' && mood !== 'BAD') {
      console.warn('[api/submit] Validation failed: invalid mood value.');
      sendJson(res, 400, {
        ok: false,
        code: 'VALIDATION_ERROR',
        error: 'Please choose how your day went (Very Good, Good, or Bad) before sending.',
      });
      return;
    }

    if (typeof entry !== 'string') {
      console.warn('[api/submit] Validation failed: entry is not a string.');
      sendJson(res, 400, {
        ok: false,
        code: 'VALIDATION_ERROR',
        error: 'Please write a few words about your day before sending.',
      });
      return;
    }

    const normalizedEntry = entry.replace(/\r\n/g, '\n').trim();
    if (normalizedEntry.length === 0) {
      console.warn('[api/submit] Validation failed: empty entry.');
      sendJson(res, 400, {
        ok: false,
        code: 'VALIDATION_ERROR',
        error: 'Your journal page is still empty. Share a little about your day before sending.',
      });
      return;
    }

    if (normalizedEntry.length > MAX_ENTRY_CHARS) {
      console.warn(`[api/submit] Validation failed: entry length ${normalizedEntry.length} exceeded max.`);
      sendJson(res, 400, {
        ok: false,
        code: 'VALIDATION_ERROR',
        error: 'This entry is extraordinarily long. Please split it into two separate submissions.',
      });
      return;
    }

    let normalizedTitle = '';
    if (title !== undefined && title !== null) {
      if (typeof title !== 'string') {
        console.warn('[api/submit] Validation failed: title is not a string.');
        sendJson(res, 400, {
          ok: false,
          code: 'VALIDATION_ERROR',
          error: 'Journal title must be plain text.',
        });
        return;
      }
      normalizedTitle = title.replace(/\r\n/g, ' ').trim();
      if (normalizedTitle.length > MAX_TITLE_CHARS) {
        console.warn(`[api/submit] Validation failed: title length ${normalizedTitle.length} exceeded max.`);
        sendJson(res, 400, {
          ok: false,
          code: 'VALIDATION_ERROR',
          error: `Journal title should be ${MAX_TITLE_CHARS} characters or fewer.`,
        });
        return;
      }
    }

    const rawId = typeof clientSubmissionId === 'string' ? clientSubmissionId.trim() : '';
    const submissionId =
      rawId && /^[a-zA-Z0-9_-]{8,128}$/.test(rawId) ? rawId : crypto.randomUUID();

    const existing = submissionStore.get(submissionId);
    if (existing?.status === 'in_flight') {
      console.info('[api/submit] Duplicate in-flight submission blocked.');
      sendJson(res, 409, {
        ok: false,
        code: 'DUPLICATE_IN_FLIGHT',
        error: 'Your journal entry is already on its way. Please wait a moment.',
      });
      return;
    }
    if (existing?.status === 'sent' && existing.result) {
      console.info('[api/submit] Idempotent replay returned cached delivery receipt.');
      sendJson(res, 200, { ...existing.result, alreadyDelivered: true });
      return;
    }

    const contentHash = crypto
      .createHash('sha256')
      .update(`${mood}\n${normalizedTitle}\n${normalizedEntry}`)
      .digest('hex');

    const recentContent = recentContentHashes.get(contentHash);
    if (recentContent && now - recentContent.createdAt < CONTENT_DEDUP_WINDOW_MS) {
      console.info('[api/submit] Duplicate content within 30s window deduplicated.');
      sendJson(res, 200, { ...recentContent.result, alreadyDelivered: true });
      return;
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

    if (!botToken || !chatId) {
      const missingVars: string[] = [];
      if (!botToken) missingVars.push('TELEGRAM_BOT_TOKEN');
      if (!chatId) missingVars.push('TELEGRAM_CHAT_ID');
      console.error(`[api/submit] Missing required environment variable(s): ${missingVars.join(', ')}`);
      sendJson(res, 503, {
        ok: false,
        code: 'NOT_CONFIGURED',
        error:
          'Telegram delivery is not configured yet. Please set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in Vercel Environment Variables.',
      });
      return;
    }

    submissionStore.set(submissionId, { status: 'in_flight', createdAt: now });

    const moodLabel = MOOD_LABELS[mood];
    const { date, time } = formatKolkataDateTime(new Date());
    const messages = buildTelegramMessages({
      moodLabel,
      date,
      time,
      title: normalizedTitle,
      entry: normalizedEntry,
    });

    console.info(
      `[api/submit] Sending entry to Telegram: mood=${mood} parts=${messages.length} length=${normalizedEntry.length}`
    );

    for (let i = 0; i < messages.length; i += 1) {
      const result = await sendSingleTelegramMessage(botToken, chatId, messages[i]);
      if (!result.ok) {
        submissionStore.delete(submissionId);
        console.error(
          `[api/submit] Telegram API delivery failed on part ${i + 1}/${messages.length}: status=${result.status} reason=${result.description}`
        );

        let friendlyError =
          'We could not deliver your entry to Telegram right now. Your writing is safe — please try again.';
        if (result.status === 401 || result.status === 404) {
          friendlyError =
            'Telegram bot configuration could not be verified (invalid bot token or bot not found). Please check TELEGRAM_BOT_TOKEN.';
        } else if (result.status === 400 || result.status === 403) {
          friendlyError =
            'Telegram could not reach the target chat. Please verify TELEGRAM_CHAT_ID and make sure the bot has been started.';
        }

        sendJson(res, 502, {
          ok: false,
          code: 'TELEGRAM_ERROR',
          error: friendlyError,
        });
        return;
      }
    }

    const successPayload: JournalDeliverySuccess = {
      ok: true,
      partsSent: messages.length,
      date,
      time,
      moodLabel,
    };

    submissionStore.set(submissionId, {
      status: 'sent',
      createdAt: Date.now(),
      result: successPayload,
    });
    recentContentHashes.set(contentHash, {
      createdAt: Date.now(),
      result: successPayload,
    });

    console.info(`[api/submit] Telegram delivery succeeded: partsSent=${messages.length}`);
    sendJson(res, 200, successPayload);
  } catch (err) {
    console.error(
      '[api/submit] Unhandled serverless error:',
      err instanceof Error ? `${err.name}: ${err.message}` : 'Unknown error'
    );
    sendJson(res, 500, {
      ok: false,
      code: 'TELEGRAM_ERROR',
      error: 'Something unexpected interrupted delivery. Your writing is still here — please tap retry.',
    });
  }
}
