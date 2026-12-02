import { useState } from 'react';
import { AlertCircle, ArrowLeft, Loader2, RotateCcw, Send, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { getMoodOption, type MoodValue } from '../types/journal';
import { ListeningBubbleEmblem } from './MoodIcons';

interface JournalWriterScreenProps {
  selectedMood: MoodValue;
  title: string;
  entry: string;
  dateLabel: string;
  timeLabel: string;
  isSubmitting: boolean;
  errorMessage: string | null;
  onTitleChange: (value: string) => void;
  onEntryChange: (value: string) => void;
  onBackToMood: () => void;
  onClearDraft: () => void;
  onSubmit: () => void;
}

const WRITING_PLACEHOLDER = `Take your time, Chanchal. I'm listening...

Tell me everything about your day. What happened? What made you smile? Was something bothering you? Or is there something you simply want to share?

You can write anything here.`;

export function JournalWriterScreen({
  selectedMood,
  title,
  entry,
  dateLabel,
  timeLabel,
  isSubmitting,
  errorMessage,
  onTitleChange,
  onEntryChange,
  onBackToMood,
  onClearDraft,
  onSubmit,
}: JournalWriterScreenProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const moodOption = getMoodOption(selectedMood)!;
  const trimmedEntry = entry.trim();
  const wordCount = trimmedEntry ? trimmedEntry.split(/\s+/).length : 0;
  const hasContent = trimmedEntry.length > 0 || title.trim().length > 0;

  return (
    <motion.div
      key="screen-write"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col"
    >
      {/* Top navigation & progress row */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToMood}
          disabled={isSubmitting}
          className="-ml-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 disabled:opacity-50 whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Change mood</span>
        </button>

        <div className="flex items-center gap-2" aria-label="Step 2 of 2">
          <span className="h-2 w-2 rounded-full bg-white/30" />
          <span className="h-2 w-6 rounded-full bg-teal-400" />
        </div>
      </div>

      {/* Personalized Prompt & Listening Reassurance */}
      <div className="mb-5 flex flex-col items-center text-center lg:items-start lg:text-left">
        <ListeningBubbleEmblem className="mb-3 h-10 w-10" />

        <h1
          className="text-xl font-medium leading-snug tracking-tight text-slate-50 sm:text-2xl"
          style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
        >
          {moodOption.writingHeading}
        </h1>

        <p className="mt-2 text-[11px] font-semibold tracking-wider text-amber-200/85">
          HERE YOUR CLOSE ONE [HARSHIT], IS LISTENING TO YOU CHANCHAL
        </p>

        {/* Clean Unboxed Metadata Row (No Pills) */}
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-400 lg:justify-start tabular-nums">
          <span className={`font-medium ${moodOption.accentText}`}>
            Mood: {moodOption.label}
          </span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span>{dateLabel}</span>
          <span aria-hidden="true" className="text-slate-600">
            ·
          </span>
          <span>{timeLabel}</span>
        </div>
      </div>

      {/* Optional Journal Title */}
      <div className="mb-3">
        <label htmlFor="journal-title" className="sr-only">
          Journal title (optional)
        </label>
        <input
          id="journal-title"
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          maxLength={200}
          disabled={isSubmitting}
          placeholder="Title for today (optional)..."
          className="w-full border-b border-white/[0.1] bg-transparent px-1 py-2.5 text-sm font-medium text-slate-100 placeholder:text-slate-500 transition-colors focus:border-amber-400/70 focus:outline-none disabled:opacity-60 sm:text-base"
        />
      </div>

      {/* Spacious Writing Area */}
      <div className="relative">
        <label htmlFor="journal-entry" className="sr-only">
          Tell me about your day
        </label>
        <textarea
          id="journal-entry"
          value={entry}
          onChange={(e) => {
            onEntryChange(e.target.value);
            if (confirmClear) setConfirmClear(false);
          }}
          disabled={isSubmitting}
          rows={9}
          placeholder={WRITING_PLACEHOLDER}
          className="min-h-[240px] w-full resize-y rounded-2xl border border-white/[0.1] bg-[#0B1222]/75 px-4 py-4 text-[15px] leading-relaxed text-slate-100 placeholder:text-slate-500 transition-colors focus:border-amber-400/65 focus:outline-none focus:ring-1 focus:ring-amber-400/30 disabled:opacity-60 sm:min-h-[270px] sm:px-5 sm:text-base"
        />
      </div>

      {/* Quiet Writing Metadata & Draft Controls */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400">
        <div className="flex items-center gap-2 tabular-nums">
          <span>
            {wordCount} {wordCount === 1 ? 'word' : 'words'}
          </span>
          {hasContent && (
            <>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="text-slate-400">Draft saved locally</span>
            </>
          )}
        </div>

        {hasContent && !isSubmitting && (
          <div>
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-slate-400 transition-colors hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear draft</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-rose-300">Erase draft?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearDraft();
                    setConfirmClear(false);
                  }}
                  className="font-medium text-rose-300 underline underline-offset-2 hover:text-rose-200"
                >
                  Yes, clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="text-slate-400 hover:text-slate-200"
                >
                  Keep
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Error State with Clear Recovery */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-3 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs leading-relaxed text-rose-200 sm:text-sm"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
          <div className="flex-1">
            <p>{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Transparent Privacy Notice */}
      <p className="mt-5 text-center text-xs leading-relaxed text-slate-400 lg:text-left">
        Your journal entries will be sent directly to Harshit&apos;s Telegram account.
      </p>

      {/* Primary Submit / Retry Action */}
      <div className="mt-3">
        <button
          type="button"
          onClick={onSubmit}
          disabled={!trimmedEntry || isSubmitting}
          className={`flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl px-6 py-3.5 text-sm font-semibold tracking-wide transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F172A] whitespace-nowrap ${
            trimmedEntry && !isSubmitting
              ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-105 active:scale-[0.99]'
              : 'cursor-not-allowed border border-white/[0.06] bg-white/[0.05] text-slate-400'
          }`}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-amber-300" />
              <span className="text-slate-200">Sending to Harshit...</span>
            </>
          ) : errorMessage ? (
            <>
              <RotateCcw className="h-4 w-4" />
              <span>Retry Sending · FHIR MILEGE</span>
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              <span>Send Entry · FHIR MILEGE</span>
            </>
          )}
        </button>
      </div>
    </motion.div>
  );
}
