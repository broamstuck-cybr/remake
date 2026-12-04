import { motion } from "motion/react";

/**
 * Ported & adapted from PinUI `registry/progress-image/ProgressImage.tsx` (MIT):
 * Visual progress card with animated progress arc/bar and image reveal curtain.
 */
export interface ProgressImageProps {
  label: string;
  percent: number;
  sub?: string;
  src?: string;
}

export function ProgressImage({ label, percent, sub, src }: ProgressImageProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);

  return (
    <div className="liquid-glass glass-refract-card overflow-hidden rounded-3xl p-5">
      {src && (
        <div className="relative mb-4 aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-elevated)]">
          <img
            src={src}
            alt={label}
            className="h-full w-full object-cover transition-all duration-500"
            style={{
              filter: `saturate(${0.35 + 0.65 * (clamped / 100)})`,
            }}
          />
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{ scaleX: 1 - clamped / 100 }}
            transition={{ type: "spring", stiffness: 180, damping: 26 }}
            className="pointer-events-none absolute inset-0 origin-right bg-[var(--bg)]/65 backdrop-blur-sm"
          />
        </div>
      )}

      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-sm font-bold text-[var(--fg)]">{label}</div>
          {sub && <div className="mt-0.5 text-xs text-[var(--fg-muted)]">{sub}</div>}
        </div>

        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
          <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="var(--border-glass)"
              strokeWidth="4.5"
            />
            <motion.circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={false}
              animate={{ strokeDashoffset: offset }}
              transition={{ type: "spring", stiffness: 180, damping: 24 }}
            />
          </svg>
          <span className="absolute font-mono text-xs font-bold text-[var(--fg)] tabular-nums">
            {clamped}%
          </span>
        </div>
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border)]">
        <motion.div
          className="h-full rounded-full bg-[var(--signal)]"
          initial={false}
          animate={{ width: `${clamped}%` }}
          transition={{ type: "spring", stiffness: 200, damping: 26 }}
        />
      </div>
    </div>
  );
}

export default ProgressImage;
