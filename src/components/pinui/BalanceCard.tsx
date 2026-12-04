import { useState, type PointerEvent, type ReactNode } from "react";
import { TrendUp } from "@phosphor-icons/react";
import { motion } from "motion/react";

/**
 * Ported & adapted from PinUI `registry/balance-card/BalanceCard.tsx` (MIT):
 * Score / XP / Points liquid-glass card with pointer spotlight glow & delta pill.
 */
export interface BalanceCardProps {
  label: string;
  value: number;
  unit?: string;
  delta?: string;
  footer?: ReactNode;
}

export function BalanceCard({
  label,
  value,
  unit = "điểm",
  delta,
  footer,
}: BalanceCardProps) {
  const [spot, setSpot] = useState({ x: 50, y: 50, on: false });

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setSpot({
      x: ((e.clientX - r.left) / Math.max(1, r.width)) * 100,
      y: ((e.clientY - r.top) / Math.max(1, r.height)) * 100,
      on: true,
    });
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      onPointerMove={onMove}
      onPointerLeave={() => setSpot((s) => ({ ...s, on: false }))}
      className="liquid-glass relative overflow-hidden rounded-3xl p-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.on ? 1 : 0,
          background: `radial-gradient(220px circle at ${spot.x}% ${spot.y}%, var(--accent-soft), transparent 70%)`,
        }}
      />

      <div className="relative z-10 flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--fg-muted)]">
            {label}
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display-serif text-4xl font-bold tracking-tight text-[var(--fg)] tabular-nums">
              {value.toLocaleString("vi-VN")}
            </span>
            <span className="text-sm font-semibold text-[var(--accent)]">{unit}</span>
          </div>
        </div>

        {delta && (
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-glass)] bg-[var(--signal-soft)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--signal)]">
            <TrendUp size={13} weight="bold" />
            {delta}
          </span>
        )}
      </div>

      {footer && (
        <div className="relative z-10 mt-4 border-t border-[var(--border)] pt-3 text-xs text-[var(--fg-muted)]">
          {footer}
        </div>
      )}
    </motion.section>
  );
}

export default BalanceCard;
