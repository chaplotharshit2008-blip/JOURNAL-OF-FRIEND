import { useEffect, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { JournalWriterScreen } from './components/JournalWriterScreen';
import { MoodSelectionScreen } from './components/MoodSelectionScreen';
import { StarfieldBackground } from './components/StarfieldBackground';
import { SuccessScreen } from './components/SuccessScreen';
import {
  getKolkataClock,
  type JournalScreen,
  type MoodValue,
} from './types/journal';

const DRAFT_STORAGE_KEY = 'chanchal_journal_draft_v1';

interface SavedDraft {
  mood: MoodValue | null;
  title: string;
  entry: string;
}

function loadDraft(): SavedDraft {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return { mood: null, title: '', entry: '' };
    const parsed = JSON.parse(raw) as Partial<SavedDraft>;
    const validMood =
      parsed.mood === 'VERY_GOOD' || parsed.mood === 'GOOD' || parsed.mood === 'BAD'
        ? parsed.mood
        : null;
    return {
      mood: validMood,
      title: typeof parsed.title === 'string' ? parsed.title : '',
      entry: typeof parsed.entry === 'string' ? parsed.entry : '',
    };
  } catch {
    return { mood: null, title: '', entry: '' };
  }
}

function createSubmissionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sub_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export default function App() {
  const initialDraft = useRef<SavedDraft>(loadDraft());

  const [screen, setScreen] = useState<JournalScreen>('mood');
  const [selectedMood, setSelectedMood] = useState<MoodValue | null>(initialDraft.current.mood);
  const [title, setTitle] = useState<string>(initialDraft.current.title);
  const [entry, setEntry] = useState<string>(initialDraft.current.entry);

  const [clock, setClock] = useState(() => getKolkataClock());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deliveryReceipt, setDeliveryReceipt] = useState<{
    date: string;
    time: string;
    moodLabel: string;
    partsSent: number;
  } | null>(null);

  // Preserve the same idempotency key across retries for the same entry attempt
  const submissionIdRef = useRef<string>(createSubmissionId());

  // Live Asia/Kolkata clock
  useEffect(() => {
    const interval = window.setInterval(() => {
      setClock(getKolkataClock());
    }, 15_000);
    return () => window.clearInterval(interval);
  }, []);

  // Persist draft locally for accidental refresh/close protection
  useEffect(() => {
    try {
      if (!selectedMood && !title.trim() && !entry.trim()) {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
        return;
      }
      window.localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ mood: selectedMood, title, entry })
      );
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [selectedMood, title, entry]);

  const hasSavedTextDraft = entry.trim().length > 0 || title.trim().length > 0;

  const handleSelectMood = (mood: MoodValue) => {
    setSelectedMood(mood);
    setErrorMessage(null);
    submissionIdRef.current = createSubmissionId();
  };

  const handleTitleChange = (value: string) => {
    setTitle(value);
    setErrorMessage(null);
    submissionIdRef.current = createSubmissionId();
  };

  const handleEntryChange = (value: string) => {
    setEntry(value);
    setErrorMessage(null);
    submissionIdRef.current = createSubmissionId();
  };

  const handleClearDraft = () => {
    setTitle('');
    setEntry('');
    setErrorMessage(null);
    submissionIdRef.current = createSubmissionId();
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleResumeDraft = () => {
    if (!selectedMood) {
      setSelectedMood('GOOD');
    }
    setScreen('write');
  };

  const handleSubmit = async () => {
    if (!selectedMood || !entry.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          mood: selectedMood,
          title: title.trim(),
          entry,
          clientSubmissionId: submissionIdRef.current,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | {
            ok?: boolean;
            error?: string;
            date?: string;
            time?: string;
            moodLabel?: string;
            partsSent?: number;
          }
        | null;

      if (!response.ok || !payload?.ok) {
        setErrorMessage(
          payload?.error ||
            `Could not send your journal entry right now (status ${response.status}). Your words are safe — please try again.`
        );
        return;
      }

      // Only clear draft and show Success screen after Telegram confirms delivery
      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore
      }

      setDeliveryReceipt({
        date: payload.date || clock.dateLabel,
        time: payload.time || clock.timeLabel,
        moodLabel: payload.moodLabel || selectedMood,
        partsSent: payload.partsSent || 1,
      });
      setTitle('');
      setEntry('');
      setScreen('success');
    } catch {
      setErrorMessage(
        'A network interruption prevented delivery. Your words are still safe here — please tap Retry.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleWriteAnother = () => {
    setSelectedMood(null);
    setTitle('');
    setEntry('');
    setErrorMessage(null);
    setDeliveryReceipt(null);
    submissionIdRef.current = createSubmissionId();
    setScreen('mood');
  };

  return (
    <div className="relative min-h-[100dvh] w-full text-slate-100">
      <StarfieldBackground selectedMood={selectedMood} />

      <main className="relative z-10 mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col justify-center px-4 py-8 sm:px-8 lg:py-12">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Desktop Sanctuary Column / Mobile Quiet Brand Header */}
          <aside className="lg:col-span-5">
            <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
              <p className="text-xs font-semibold tracking-[0.22em] text-amber-300/90">
                CHANCHAL
              </p>

              <h2
                className="mt-3 hidden text-3xl font-medium leading-tight tracking-tight text-slate-50 lg:block xl:text-4xl"
                style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
              >
                A quiet place made just for your day.
              </h2>

              <p className="mt-3 hidden max-w-sm text-sm leading-relaxed text-slate-300 lg:block">
                HERE YOUR CLOSE ONE [HARSHIT], IS LISTENING TO YOU CHANCHAL.
              </p>

              <div className="mt-6 hidden w-full max-w-sm space-y-4 border-t border-white/[0.08] pt-6 text-xs leading-relaxed text-slate-400 lg:block">
                <div>
                  <p className="font-medium text-slate-200">Take your time, there’s no rush.</p>
                  <p className="mt-1">
                    Share just a single line or write out your whole day, what was special today for you. Every word and pause you leave will be kept just as you wrote it.
                  </p>
                </div>
                <div>
                  <p className="font-medium text-slate-200">Where your words go:</p>
                  <p className="mt-1">
                    Your notes will be quietly sent straight to My Telegram.
                  </p>
                </div>
              </div>
            </div>
          </aside>

          {/* Main Interactive Journal Card */}
          <section
            aria-label="Personal Journal"
            className="mx-auto w-full max-w-xl rounded-3xl border border-white/[0.09] bg-[#131C33]/85 p-5 shadow-2xl shadow-black/40 backdrop-blur-xl sm:p-8 lg:col-span-7 lg:max-w-none"
          >
            <AnimatePresence mode="wait">
              {screen === 'mood' && (
                <MoodSelectionScreen
                  selectedMood={selectedMood}
                  onSelectMood={handleSelectMood}
                  onContinue={() => selectedMood && setScreen('write')}
                  hasDraft={hasSavedTextDraft}
                  onResumeDraft={handleResumeDraft}
                  onClearDraft={handleClearDraft}
                  greeting={clock.greeting}
                  dateLabel={clock.dateLabel}
                  timeLabel={clock.timeLabel}
                />
              )}

              {screen === 'write' && selectedMood && (
                <JournalWriterScreen
                  selectedMood={selectedMood}
                  title={title}
                  entry={entry}
                  dateLabel={clock.dateLabel}
                  timeLabel={clock.timeLabel}
                  isSubmitting={isSubmitting}
                  errorMessage={errorMessage}
                  onTitleChange={handleTitleChange}
                  onEntryChange={handleEntryChange}
                  onBackToMood={() => setScreen('mood')}
                  onClearDraft={handleClearDraft}
                  onSubmit={handleSubmit}
                />
              )}

              {screen === 'success' && deliveryReceipt && (
                <SuccessScreen
                  deliveredDate={deliveryReceipt.date}
                  deliveredTime={deliveryReceipt.time}
                  moodLabel={deliveryReceipt.moodLabel}
                  partsSent={deliveryReceipt.partsSent}
                  onWriteAnother={handleWriteAnother}
                />
              )}
            </AnimatePresence>
          </section>
        </div>

        {/* Quiet Mobile Footer */}
        <footer className="mt-6 text-center text-[11px] text-slate-500 lg:hidden">
          HERE YOUR CLOSE ONE [HARSHIT], IS LISTENING TO YOU CHANCHAL
        </footer>
      </main>
    </div>
  );
}
