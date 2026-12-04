import { useState } from "react";
import { CalendarBlank } from "@phosphor-icons/react";
import { LayoutGroup, motion } from "motion/react";

/**
 * Ported & adapted from PinUI `registry/calendar-card/CalendarCard.tsx` (MIT):
 * Interactive monthly study calendar card with `layoutId` spring selection square,
 * 4-segment monthly progress bar, and active study-day badges.
 */
export interface CalendarCardProps {
  activeDays: number[];
  monthLabel?: string;
  selectedDay?: number;
  onSelectDay?: (day: number) => void;
}

const WEEKDAYS = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const SPRING = { type: "spring", visualDuration: 0.38, bounce: 0.16 } as const;

export function CalendarCard({
  activeDays,
  monthLabel = "Tháng học tập",
  selectedDay: controlledDay,
  onSelectDay,
}: CalendarCardProps) {
  const today = new Date().getDate();
  const [internalDay, setInternalDay] = useState(controlledDay ?? today);
  const selected = controlledDay ?? internalDay;
  const activeSet = new Set(activeDays);
  const daysInMonth = 30;
  const segments = 4;
  const progressRatio = selected / daysInMonth;

  const pickDay = (d: number) => {
    setInternalDay(d);
    onSelectDay?.(d);
  };

  return (
    <LayoutGroup>
      <section aria-label={monthLabel} className="liquid-glass rounded-3xl p-5 sm:p-6">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <span className="font-display-serif text-3xl font-bold text-[var(--fg)] tabular-nums">
              {selected}
            </span>
            <span className="text-sm font-semibold text-[var(--fg-muted)]">{monthLabel}</span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--signal)]">
            <CalendarBlank size={14} weight="fill" />
            <span className="tabular-nums">{activeDays.length} ngày học</span>
          </div>
        </header>

        {/* 4-segment progress bar (PinUI CalendarCard signature) */}
        <div aria-hidden="true" className="mt-3 grid grid-cols-4 gap-1.5">
          {Array.from({ length: segments }, (_, i) => {
            const part = Math.max(0, Math.min(1, progressRatio * segments - i));
            return (
              <span key={i} className="h-1 overflow-hidden rounded-full bg-[var(--border)]">
                <motion.span
                  className="block h-full origin-left bg-[var(--accent)]"
                  initial={false}
                  animate={{ scaleX: part }}
                  transition={SPRING}
                />
              </span>
            );
          })}
        </div>

        {/* Weekday Headers */}
        <div className="mt-4 grid grid-cols-7 gap-1 text-center font-mono text-[10px] font-semibold text-[var(--fg-dim)]">
          {WEEKDAYS.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>

        {/* Days Grid */}
        <div role="grid" aria-label={monthLabel} className="mt-1.5 grid grid-cols-7 gap-1">
          {Array.from({ length: daysInMonth }, (_, i) => {
            const day = i + 1;
            const isSelected = day === selected;
            const isStudied = activeSet.has(day);
            return (
              <button
                key={day}
                type="button"
                role="gridcell"
                aria-selected={isSelected}
                onClick={() => pickDay(day)}
                className="relative flex h-9 items-center justify-center rounded-xl text-xs font-semibold tabular-nums transition-colors"
              >
                {isSelected && (
                  <motion.span
                    layoutId="ts-cal-selected"
                    transition={SPRING}
                    className="absolute inset-0 rounded-xl bg-[var(--accent)]"
                  />
                )}
                {!isSelected && isStudied && (
                  <span className="absolute inset-1 rounded-lg bg-[var(--signal-soft)]" />
                )}
                <span
                  className={`relative z-10 ${
                    isSelected
                      ? "text-[var(--accent-ink)]"
                      : isStudied
                        ? "text-[var(--signal)]"
                        : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  {day}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </LayoutGroup>
  );
}

export default CalendarCard;
