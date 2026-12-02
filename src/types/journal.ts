export type MoodValue = 'VERY_GOOD' | 'GOOD' | 'BAD';

export type JournalScreen = 'mood' | 'write' | 'success';

export interface MoodOption {
  id: MoodValue;
  label: string;
  description: string;
  writingHeading: string;
  accentText: string;
  accentBorder: string;
  accentGlow: string;
  accentBg: string;
  ambientHex: string;
}

export const MOOD_OPTIONS: MoodOption[] = [
  {
    id: 'VERY_GOOD',
    label: 'Very Good',
    description: 'A wonderful, exciting, happy, or memorable day',
    writingHeading: 'That sounds wonderful, Chanchal! Tell me everything.',
    accentText: 'text-amber-300',
    accentBorder: 'border-amber-400/70',
    accentGlow: 'shadow-[0_0_28px_-6px_rgba(251,191,36,0.35)]',
    accentBg: 'bg-amber-400/[0.09]',
    ambientHex: 'rgba(245, 158, 11, 0.14)',
  },
  {
    id: 'GOOD',
    label: 'Good',
    description: 'A normal, peaceful, decent, or satisfactory day',
    writingHeading: 'Glad to hear that. How did your day go?',
    accentText: 'text-teal-300',
    accentBorder: 'border-teal-400/70',
    accentGlow: 'shadow-[0_0_28px_-6px_rgba(45,212,191,0.3)]',
    accentBg: 'bg-teal-400/[0.09]',
    ambientHex: 'rgba(45, 212, 191, 0.12)',
  },
  {
    id: 'BAD',
    label: 'Bad',
    description: 'A difficult, stressful, or emotionally heavy day',
    writingHeading: "Some days are difficult. Take your time, Chanchal. I'm listening.",
    accentText: 'text-violet-300',
    accentBorder: 'border-violet-400/70',
    accentGlow: 'shadow-[0_0_28px_-6px_rgba(192,132,252,0.3)]',
    accentBg: 'bg-violet-400/[0.09]',
    ambientHex: 'rgba(167, 139, 250, 0.13)',
  },
];

export function getMoodOption(mood: MoodValue | null): MoodOption | undefined {
  if (!mood) return undefined;
  return MOOD_OPTIONS.find((item) => item.id === mood);
}

export function getKolkataClock(): {
  greeting: string;
  dateLabel: string;
  timeLabel: string;
} {
  const now = new Date();

  const hourStr = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    hour12: false,
  }).format(now);
  const hour = Number.parseInt(hourStr, 10);

  let greeting = 'Good evening, Chanchal';
  if (hour >= 5 && hour < 12) {
    greeting = 'Good morning, Chanchal';
  } else if (hour >= 12 && hour < 17) {
    greeting = 'Good afternoon, Chanchal';
  } else if (hour >= 17 && hour < 22) {
    greeting = 'Good evening, Chanchal';
  } else {
    greeting = 'Quiet night, Chanchal';
  }

  const dateLabel = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(now);

  const timeLabel = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
    .format(now)
    .toUpperCase();

  return {
    greeting,
    dateLabel,
    timeLabel: `${timeLabel} IST`,
  };
}
