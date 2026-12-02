# Chanchal — A Personal Digital Journal

A warm, private-feeling digital journal crafted specifically for **Chanchal**, where every entry is delivered directly to Harshit's Telegram account (`@MyLittleJournalBot`).

> *"HERE YOUR CLOSE ONE [HARSHIT], IS LISTENING TO YOU CHANCHAL."*

---

## Features

- **Two-Stage Journaling Flow**: Mood selection (*Very Good*, *Good*, or *Bad*) followed by a distraction-free writing space that preserves her mood selection and text if she switches back.
- **Direct Telegram Delivery**: Secure server-side `/api/journal` endpoint sends formatted entries directly to Harshit's Telegram chat using the official Telegram Bot API.
- **Long-Entry Safety**: Automatically splits entries longer than Telegram's 4,096-character limit into cleanly numbered messages while preserving line breaks, emojis, and special characters.
- **Asia/Kolkata Timezone**: Automatically stamps every entry with the current date and time in IST.
- **Duplicate & Abuse Protection**: Prevents accidental double-submissions and applies gentle rate limiting.
- **Local Draft Protection**: Automatically saves unfinished writing in the browser so accidental refreshes don't erase her thoughts, with a clear option to discard drafts.

---

## Environment Variables

Create a `.env` file locally (never commit `.env` to GitHub) or add these in your hosting platform's Environment Variables panel:

| Variable | Description | Where to get it |
|---|---|---|
| `TELEGRAM_BOT_TOKEN` | Secret Bot Token for `@MyLittleJournalBot` | From `@BotFather` on Telegram |
| `TELEGRAM_CHAT_ID` | Harshit's personal numeric Telegram Chat ID | From `https://api.telegram.org/bot<TOKEN>/getUpdates` after messaging your bot |

---

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Open `.env` and fill in your `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`.
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000` in your browser.

---

## Deploying to Vercel (Free Tier)

1. Push this project to your **private GitHub repository** (`chaplotharshit2008-blip/JOURNAL-OF-FRIEND`).
   - **Important**: Make sure `package.json`, `index.html`, `vercel.json`, `src/`, `api/`, and `lib/` sit directly at the **top level** of your GitHub repository (not inside an extra outer folder).
   - Verify `.env` is NOT committed (`.gitignore` already excludes `.env*`).
2. Sign in to [Vercel](https://vercel.com) and click **Add New → Project**.
3. Import your private GitHub repository (`JOURNAL-OF-FRIEND`).
4. Under **Build and Output Settings** (if not auto-filled by `vercel.json`):
   - **Framework Preset**: `Vite`
   - **Root Directory**: `./` (leave blank/default if `package.json` is at the top level of GitHub)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Before clicking Deploy, expand **Environment Variables** and add:
   - Name: `TELEGRAM_BOT_TOKEN` → Value: *(paste your bot token)*
   - Name: `TELEGRAM_CHAT_ID` → Value: *(paste your numeric chat ID)*
6. Click **Deploy**.
7. Once deployed, open your live Vercel URL, select a mood, write a short test note, and click **Send Entry · FHIR MILEGE** to verify it arrives in Telegram.
