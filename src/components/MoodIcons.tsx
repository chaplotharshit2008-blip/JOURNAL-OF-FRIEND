import type { MoodValue } from '../types/journal';

export function CelestialStarEmblem({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="starGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="starGold" x1="16" y1="10" x2="48" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="url(#starGlow)" />
      <path
        d="M32 8L36.8 25.2L54 32L36.8 38.8L32 56L27.2 38.8L10 32L27.2 25.2L32 8Z"
        fill="url(#starGold)"
      />
      <path
        d="M46 14L47.7 18.3L52 20L47.7 21.7L46 26L44.3 21.7L40 20L44.3 18.3L46 14Z"
        fill="#FDE68A"
        opacity="0.85"
      />
    </svg>
  );
}

export function MoodEmblem({
  mood,
  selected,
}: {
  mood: MoodValue;
  selected?: boolean;
}) {
  if (mood === 'VERY_GOOD') {
    return (
      <svg viewBox="0 0 40 40" fill="none" className="h-9 w-9 shrink-0" aria-hidden="true">
        <circle
          cx="20"
          cy="20"
          r="18"
          className={selected ? 'fill-amber-400/20' : 'fill-amber-400/10'}
        />
        <circle
          cx="20"
          cy="20"
          r="7.5"
          stroke="#FBBF24"
          strokeWidth="1.75"
          fill={selected ? '#FBBF24' : 'none'}
          fillOpacity={selected ? 0.25 : 0}
        />
        <path
          d="M20 7.5V10M20 30V32.5M7.5 20H10M30 20H32.5M11.2 11.2L13 13M27 27L28.8 28.8M28.8 11.2L27 13M13 27L11.2 28.8"
          stroke="#FCD34D"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (mood === 'GOOD') {
    return (
      <svg viewBox="0 0 40 40" fill="none" className="h-9 w-9 shrink-0" aria-hidden="true">
        <circle
          cx="20"
          cy="20"
          r="18"
          className={selected ? 'fill-teal-400/20' : 'fill-teal-400/10'}
        />
        <path
          d="M25.5 24.5C24.2 25.1 22.8 25.5 21.2 25.5C15.9 25.5 11.5 21.1 11.5 15.8C11.5 14.2 11.9 12.8 12.5 11.5C10 13 8.5 15.7 8.5 18.8C8.5 23.6 12.4 27.5 17.2 27.5C20.3 27.5 23 26 24.5 23.5"
          transform="translate(3 0)"
          stroke="#5EEAD4"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill={selected ? '#2DD4BF' : 'none'}
          fillOpacity={selected ? 0.2 : 0}
        />
        <path
          d="M27.5 12.5L28.3 14.7L30.5 15.5L28.3 16.3L27.5 18.5L26.7 16.3L24.5 15.5L26.7 14.7L27.5 12.5Z"
          fill="#99F6E4"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 40 40" fill="none" className="h-9 w-9 shrink-0" aria-hidden="true">
      <circle
        cx="20"
        cy="20"
        r="18"
        className={selected ? 'fill-violet-400/20' : 'fill-violet-400/10'}
      />
      <path
        d="M14.5 24.5H26.5C28.7 24.5 30.5 22.7 30.5 20.5C30.5 18.5 29 16.8 27 16.6C26.4 13.6 23.7 11.5 20.5 11.5C16.9 11.5 14 14.4 14 18C11.8 18.3 10.2 20.1 10.2 22.3C10.2 23.5 12.1 24.5 14.5 24.5Z"
        stroke="#C4B5FD"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={selected ? '#A78BFA' : 'none'}
        fillOpacity={selected ? 0.2 : 0}
      />
      <path
        d="M16 28L15 30.5M20.5 28L19.5 30.5M25 28L24 30.5"
        stroke="#DDD6FE"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ListeningBubbleEmblem({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="6" width="40" height="30" rx="14" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" />
      <path d="M16 36L12 43L23 36" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.16)" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="17" cy="21" r="2.2" fill="#FDE68A" />
      <circle cx="24" cy="21" r="2.2" fill="#FBBF24" />
      <circle cx="31" cy="21" r="2.2" fill="#FDE68A" />
    </svg>
  );
}

export function HeartLetterEmblem({ className = 'w-16 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 72" fill="none" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="sentHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="36" cy="36" r="34" fill="url(#sentHalo)" />
      <rect
        x="14"
        y="21"
        width="44"
        height="30"
        rx="6"
        fill="rgba(255, 255, 255, 0.07)"
        stroke="#FCD34D"
        strokeWidth="1.75"
      />
      <path
        d="M15.5 23L36 38.5L56.5 23"
        stroke="#FCD34D"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M36 32.5C36 32.5 31 28.9 31 25.8C31 24.1 32.3 22.8 33.9 22.8C34.9 22.8 35.6 23.3 36 24.1C36.4 23.3 37.1 22.8 38.1 22.8C39.7 22.8 41 24.1 41 25.8C41 28.9 36 32.5 36 32.5Z"
        fill="#FB7185"
      />
    </svg>
  );
}
