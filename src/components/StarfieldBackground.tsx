import type { CSSProperties } from 'react';
import { getMoodOption, type MoodValue } from '../types/journal';

interface StarPoint {
  id: number;
  left: string;
  top: string;
  size: number;
  duration: string;
  delay: string;
}

const STARS: StarPoint[] = [
  { id: 1, left: '8%', top: '12%', size: 2, duration: '4.8s', delay: '0.2s' },
  { id: 2, left: '19%', top: '28%', size: 1.5, duration: '6.2s', delay: '1.1s' },
  { id: 3, left: '34%', top: '9%', size: 2.5, duration: '5.5s', delay: '0.7s' },
  { id: 4, left: '48%', top: '18%', size: 1.5, duration: '7.1s', delay: '2.4s' },
  { id: 5, left: '63%', top: '11%', size: 2, duration: '5.1s', delay: '1.8s' },
  { id: 6, left: '78%', top: '22%', size: 2.5, duration: '6.5s', delay: '0.4s' },
  { id: 7, left: '91%', top: '14%', size: 1.5, duration: '5.9s', delay: '2.9s' },
  { id: 8, left: '12%', top: '54%', size: 2, duration: '6.8s', delay: '1.5s' },
  { id: 9, left: '26%', top: '76%', size: 1.5, duration: '5.4s', delay: '0.9s' },
  { id: 10, left: '41%', top: '65%', size: 2, duration: '7.4s', delay: '2.1s' },
  { id: 11, left: '57%', top: '83%', size: 2.5, duration: '5.7s', delay: '0.6s' },
  { id: 12, left: '72%', top: '59%', size: 1.5, duration: '6.3s', delay: '1.9s' },
  { id: 13, left: '87%', top: '72%', size: 2, duration: '4.9s', delay: '2.7s' },
  { id: 14, left: '5%', top: '88%', size: 2, duration: '6.1s', delay: '1.3s' },
  { id: 15, left: '94%', top: '44%', size: 1.5, duration: '5.3s', delay: '0.5s' },
  { id: 16, left: '52%', top: '42%', size: 1.5, duration: '6.9s', delay: '3.1s' },
];

export function StarfieldBackground({ selectedMood }: { selectedMood: MoodValue | null }) {
  const moodConfig = getMoodOption(selectedMood);
  const ambientColor = moodConfig ? moodConfig.ambientHex : 'rgba(245, 158, 11, 0.10)';

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
      {/* Base twilight gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 90% 70% at 50% 0%, #192647 0%, #0E162B 52%, #080D1A 100%)',
        }}
      />

      {/* Mood-responsive soft atmospheric glow */}
      <div
        className="absolute -top-32 left-1/2 h-[540px] w-[780px] -translate-x-1/2 rounded-full blur-3xl transition-colors duration-700"
        style={{
          background: `radial-gradient(circle, ${ambientColor} 0%, transparent 70%)`,
        }}
      />

      <div
        className="absolute bottom-[-180px] right-[-120px] h-[420px] w-[420px] rounded-full blur-3xl"
        style={{
          background: 'radial-gradient(circle, rgba(56, 189, 248, 0.06) 0%, transparent 72%)',
        }}
      />

      {/* Twinkling star points */}
      {STARS.map((star) => {
        const style = {
          left: star.left,
          top: star.top,
          width: `${star.size}px`,
          height: `${star.size}px`,
          '--twinkle-duration': star.duration,
          '--twinkle-delay': star.delay,
        } as CSSProperties;

        return (
          <span
            key={star.id}
            className="animate-star-twinkle absolute rounded-full bg-slate-200/80"
            style={style}
          />
        );
      })}
    </div>
  );
}
