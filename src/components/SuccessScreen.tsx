import { PenLine } from 'lucide-react';
import { motion } from 'motion/react';
import { HeartLetterEmblem } from './MoodIcons';

interface SuccessScreenProps {
  deliveredDate: string;
  deliveredTime: string;
  moodLabel: string;
  partsSent: number;
  onWriteAnother: () => void;
}

export function SuccessScreen({
  deliveredDate,
  deliveredTime,
  moodLabel,
  partsSent,
  onWriteAnother,
}: SuccessScreenProps) {
  return (
    <motion.div
      key="screen-success"
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col items-center py-6 text-center"
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.08, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="mb-4"
      >
        <HeartLetterEmblem className="h-20 w-20" />
      </motion.div>

      <h1
        className="max-w-md text-2xl font-medium leading-snug tracking-tight text-slate-50 sm:text-3xl"
        style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
      >
        Your thoughts have reached someone who cares. ❤️
      </h1>

      <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
        Thank you for sharing your day, Chanchal.
      </p>

      {/* Unboxed Delivery Summary */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-slate-400 tabular-nums">
        <span>Mood: {moodLabel}</span>
        <span aria-hidden="true" className="text-slate-600">
          ·
        </span>
        <span>{deliveredDate}</span>
        <span aria-hidden="true" className="text-slate-600">
          ·
        </span>
        <span>{deliveredTime}</span>
        {partsSent > 1 && (
          <>
            <span aria-hidden="true" className="text-slate-600">
              ·
            </span>
            <span>Sent in {partsSent} parts</span>
          </>
        )}
      </div>

      {/* Warm Parting Signature */}
      <div className="mt-8 w-full max-w-sm border-t border-white/[0.08] pt-6">
        <p
          className="text-base font-medium tracking-wider text-amber-300"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          FHIR MILEGE
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">
          Whenever you want to talk again, this space is always waiting for you.
        </p>
      </div>

      <button
        type="button"
        onClick={onWriteAnother}
        className="mt-7 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.05] px-6 py-3 text-sm font-medium text-slate-100 transition-all hover:border-amber-400/50 hover:bg-white/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 whitespace-nowrap"
      >
        <PenLine className="h-4 w-4 text-amber-300" />
        <span>Write Another Entry</span>
      </button>
    </motion.div>
  );
}
