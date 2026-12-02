import { ArrowRight, Check } from 'lucide-react';
import { motion } from 'motion/react';
import { MOOD_OPTIONS, type MoodValue } from '../types/journal';
import { CelestialStarEmblem, MoodEmblem } from './MoodIcons';

interface MoodSelectionScreenProps {
  selectedMood: MoodValue | null;
  onSelectMood: (mood: MoodValue) => void;
  onContinue: () => void;
  hasDraft: boolean;
  onResumeDraft: () => void;
  onClearDraft: () => void;
  greeting: string;
  dateLabel: string;
  timeLabel: string;
}

export function MoodSelectionScreen({
  selectedMood,
  onSelectMood,
  onContinue,
  hasDraft,
  onResumeDraft,
  onClearDraft,
  greeting,
  dateLabel,
  timeLabel,
}: MoodSelectionScreenProps) {
  return (
    <motion.div
      key="screen-mood"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col"
    >
      {/* Top step indicator & IST metadata */}
      <div className="mb-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2" aria-label="Step 1 of 2">
          <span className="h-2 w-6 rounded-full bg-amber-400 transition-all" />
          <span className="h-2 w-2 rounded-full bg-white/20 transition-all" />
        </div>
        <div className="text-right text-xs text-slate-400 tabular-nums">
          <span>{dateLabel}</span>
          <span className="mx-1.5 text-slate-600" aria-hidden="true">
            ·
          </span>
          <span>{timeLabel}</span>
        </div>
      </div>

      {/* Hero Greeting */}
      <div className="mb-7 flex flex-col items-center text-center lg:items-start lg:text-left">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="mb-3"
        >
          <CelestialStarEmblem className="h-12 w-12" />
        </motion.div>

        <p className="mb-1.5 text-xs font-medium tracking-wide text-amber-300/90">
          {greeting}
        </p>

        <h1
          className="text-2xl font-medium tracking-tight text-slate-50 sm:text-3xl"
          style={{ fontFamily: 'var(--font-display)', textWrap: 'balance' }}
        >
          Hey Chanchal, how was your day?
        </h1>

        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-300 sm:text-[15px]">
          Every day has a story. I&apos;d love to hear yours.
        </p>
      </div>

      {/* Mood Cards */}
      <div className="space-y-3" role="radiogroup" aria-label="Select how your day went">
        {MOOD_OPTIONS.map((option) => {
          const isSelected = selectedMood === option.id;

          return (
            <motion.button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectMood(option.id)}
              whileTap={{ scale: 0.985 }}
              transition={{ duration: 0.14 }}
              className={`group relative flex min-h-[76px] w-full items-center gap-4 rounded-2xl border px-4 py-3.5 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F172A] ${
                isSelected
                  ? `${option.accentBorder} ${option.accentBg} ${option.accentGlow}`
                  : 'border-white/[0.08] bg-white/[0.03] hover:border-white/[0.18] hover:bg-white/[0.06]'
              }`}
            >
              <MoodEmblem mood={option.id} selected={isSelected} />

              <div className="min-w-0 flex-1">
                <div
                  className={`text-base font-semibold tracking-tight transition-colors ${
                    isSelected ? option.accentText : 'text-slate-100'
                  }`}
                >
                  {option.label}
                </div>
                <p className="mt-0.5 text-xs leading-snug text-slate-400 sm:text-[13px]">
                  {option.description}
                </p>
              </div>

              <div
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${
                  isSelected
                    ? `${option.accentBorder} bg-white/10 ${option.accentText}`
                    : 'border-white/15 bg-transparent text-transparent group-hover:border-white/30'
                }`}
                aria-hidden="true"
              >
                <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Optional Saved Draft Banner */}
      {hasDraft && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-xs text-slate-300">
          <span>You have an unsent draft saved on this device.</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onResumeDraft}
              className="font-medium text-amber-300 underline-offset-4 hover:underline whitespace-nowrap"
            >
              Resume draft
            </button>
            <button
              type="button"
              onClick={onClearDraft}
              className="text-slate-400 hover:text-slate-200 whitespace-nowrap"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Primary Action */}
      <div className="mt-6">
        <button
          type="button"
          onClick={onContinue}
          disabled={!selectedMood}
          className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold tracking-wide transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F172A] whitespace-nowrap ${
            selectedMood
              ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-400 text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-105 active:scale-[0.99]'
              : 'cursor-not-allowed border border-white/[0.06] bg-white/[0.05] text-slate-500'
          }`}
        >
          <span>{selectedMood ? 'Continue to Write' : 'Select a mood to continue'}</span>
          {selectedMood && <ArrowRight className="h-4 w-4" />}
        </button>
      </div>
    </motion.div>
  );
}
