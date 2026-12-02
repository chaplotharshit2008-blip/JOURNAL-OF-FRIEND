import crypto from 'node:crypto';

export type MoodValue = 'VERY_GOOD' | 'GOOD' | 'BAD';

export interface JournalSubmissionInput {
  mood?: unknown;
  title?: unknown;
  entry?: unknown;
  clientSubmissionId?: unknown;
}

export interface JournalDeliverySuccess {
  ok: true;
  partsSent: number;
  date: string;
  time: string;
  moodLabel: string;
  alreadyDelivered?: boolean;
}

export interface JournalDeliveryError {
  ok: false;
  status: number;
  error: string;
  code:
    | 'VALIDATION_ERROR'
    | 'RATE_LIMITED'
    | 'DUPLICATE_IN_FLIGHT'
    | 'NOT_CONFIGURED'
    | 'TELEGRAM_ERROR';
}

export type JournalDeliveryResult = JournalDeliverySuccess | JournalDeliveryError;

const MOOD_LABELS: Record<MoodValue, string> = {
  VERY_GOOD: 'VERY GOOD',
  GOOD: 'GOOD',
  BAD: 'BAD',
};

const MAX_TELEGRAM_CHARS = 3800; // Safe margin below Telegram's 4096-char limit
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

export function formatKolkataDateTime(date: Date = new Date()): { date: string; time: string } {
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

  // Avoid splitting surrogate pairs (emojis)
  if (end > start && isHighSurrogate(text.charCodeAt(end - 1))) {
    end -= 1;
  }

  // Prefer natural break points when splitting long prose
  const slice = text.slice(start, end);
  const minAcceptable = Math.floor(maxLen * 0.55);

  const paraIdx = slice.lastIndexOf('\n\n');
  if (paraIdx >= minAcceptable) {
    return start + paraIdx + 2;
  }

  const lineIdx = slice.lastIndexOf('\n');
  if (lineIdx >= minAcceptable) {
    return start + lineIdx + 1;
  }

  const spaceIdx = slice.lastIndexOf(' ');
  if (spaceIdx >= minAcceptable) {
    return start + spaceIdx + 1;
  }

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

export function buildTelegramMessages(params: {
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

  // Reserve space for part indicators when splitting across multiple messages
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

export function isTelegramConfigured(): boolean {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  return Boolean(token && chatId);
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
        description: data?.description || 'Telegram rejected the message request.',
      };
    }

    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';
    return {
      ok: false,
      status: 504,
      description: message.includes('Timeout') ? 'Telegram request timed out.' : 'Unable to reach Telegram servers.',
    };
  }
}

export async function processJournalSubmission(
  input: JournalSubmissionInput,
  clientIp: string
): Promise<JournalDeliveryResult> {
  const now = Date.now();
  pruneStores(now);

  if (!checkRateLimit(clientIp, now)) {
    return {
      ok: false,
      status: 429,
      code: 'RATE_LIMITED',
      error: "You've sent several entries very quickly. Please take a breath and try again in a minute.",
    };
  }

  // Validate mood
  if (input.mood !== 'VERY_GOOD' && input.mood !== 'GOOD' && input.mood !== 'BAD') {
    return {
      ok: false,
      status: 400,
      code: 'VALIDATION_ERROR',
      error: 'Please choose how your day went (Very Good, Good, or Bad) before sending.',
    };
  }

  // Validate journal entry
  if (typeof input.entry !== 'string') {
    return {
      ok: false,
      status: 400,
      code: 'VALIDATION_ERROR',
      error: 'Please write a few words about your day before sending.',
    };
  }

  const normalizedEntry = input.entry.replace(/\r\n/g, '\n').trim();
  if (normalizedEntry.length === 0) {
    return {
      ok: false,
      status: 400,
      code: 'VALIDATION_ERROR',
      error: 'Your journal page is still empty. Share a little about your day before sending.',
    };
  }

  if (normalizedEntry.length > MAX_ENTRY_CHARS) {
    return {
      ok: false,
      status: 400,
      code: 'VALIDATION_ERROR',
      error: 'This entry is extraordinarily long. Please split it into two separate submissions.',
    };
  }

  // Validate optional title
  let normalizedTitle = '';
  if (input.title !== undefined && input.title !== null) {
    if (typeof input.title !== 'string') {
      return {
        ok: false,
        status: 400,
        code: 'VALIDATION_ERROR',
        error: 'Journal title must be plain text.',
      };
    }
    normalizedTitle = input.title.replace(/\r\n/g, ' ').trim();
    if (normalizedTitle.length > MAX_TITLE_CHARS) {
      return {
        ok: false,
        status: 400,
        code: 'VALIDATION_ERROR',
        error: `Journal title should be ${MAX_TITLE_CHARS} characters or fewer.`,
      };
    }
  }

  // Validate idempotency key
  const rawId = typeof input.clientSubmissionId === 'string' ? input.clientSubmissionId.trim() : '';
  const submissionId =
    rawId && /^[a-zA-Z0-9_-]{8,128}$/.test(rawId)
      ? rawId
      : crypto.randomUUID();

  const existing = submissionStore.get(submissionId);
  if (existing?.status === 'in_flight') {
    return {
      ok: false,
      status: 409,
      code: 'DUPLICATE_IN_FLIGHT',
      error: 'Your journal entry is already on its way. Please wait a moment.',
    };
  }
  if (existing?.status === 'sent' && existing.result) {
    return {
      ...existing.result,
      alreadyDelivered: true,
    };
  }

  // Secondary content-hash deduplication against accidental double submits
  const contentHash = crypto
    .createHash('sha256')
    .update(`${input.mood}\n${normalizedTitle}\n${normalizedEntry}`)
    .digest('hex');

  const recentContent = recentContentHashes.get(contentHash);
  if (recentContent && now - recentContent.createdAt < CONTENT_DEDUP_WINDOW_MS) {
    return {
      ...recentContent.result,
      alreadyDelivered: true,
    };
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();

  if (!botToken || !chatId) {
    return {
      ok: false,
      status: 503,
      code: 'NOT_CONFIGURED',
      error:
        'Telegram delivery is not configured yet. Please set TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID in your server environment variables.',
    };
  }

  submissionStore.set(submissionId, {
    status: 'in_flight',
    createdAt: now,
  });

  try {
    const moodLabel = MOOD_LABELS[input.mood];
    const { date, time } = formatKolkataDateTime(new Date());
    const messages = buildTelegramMessages({
      moodLabel,
      date,
      time,
      title: normalizedTitle,
      entry: normalizedEntry,
    });

    for (let i = 0; i < messages.length; i += 1) {
      const result = await sendSingleTelegramMessage(botToken, chatId, messages[i]);
      if (!result.ok) {
        submissionStore.delete(submissionId);
        console.error(
          `[Journal] Telegram delivery failed on part ${i + 1}/${messages.length}: status=${result.status} reason=${result.description}`
        );

        let friendlyError =
          'We could not deliver your entry to Telegram right now. Your writing is safe — please try again.';
        if (result.status === 401 || result.status === 404) {
          friendlyError =
            'Telegram bot configuration could not be verified (invalid bot token or bot not found). Please check TELEGRAM_BOT_TOKEN.';
        } else if (result.status === 400 || result.status === 403) {
          friendlyError =
            'Telegram could not reach Harshit’s chat. Please verify TELEGRAM_CHAT_ID and make sure the bot has been started.';
        }

        return {
          ok: false,
          status: 502,
          code: 'TELEGRAM_ERROR',
          error: friendlyError,
        };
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

    return successPayload;
  } catch (err) {
    submissionStore.delete(submissionId);
    console.error('[Journal] Unexpected delivery failure:', err instanceof Error ? err.message : 'Unknown error');
    return {
      ok: false,
      status: 502,
      code: 'TELEGRAM_ERROR',
      error: 'Something unexpected interrupted delivery. Your writing is still here — please tap retry.',
    };
  }
}
