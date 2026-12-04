import { ClockCounterClockwise } from "@phosphor-icons/react";
import { motion } from "motion/react";

/**
 * Ported & adapted from PinUI `registry/session-list/SessionList.tsx` (MIT):
 * Interactive study/attempt history list with segmented progress track and hover physics.
 */
export interface SessionListItem {
  id: string;
  title: string;
  meta: string;
  badge: string;
  onClick?: () => void;
}

export interface SessionListProps {
  items: SessionListItem[];
  title?: string;
  emptyText?: string;
}

export function SessionList({
  items,
  title = "Lịch sử phiên học",
  emptyText = "Chưa có phiên hoạt động nào được ghi nhận.",
}: SessionListProps) {
  return (
    <section aria-label={title} className="liquid-glass rounded-3xl p-5 sm:p-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--signal-soft)] text-[var(--signal)]">
            <ClockCounterClockwise size={17} />
          </span>
          <h3 className="text-base font-bold text-[var(--fg)]">{title}</h3>
        </div>
        <span className="font-mono text-xs text-[var(--fg-muted)] tabular-nums">
          {items.length} phiên
        </span>
      </header>

      {/* Segmented timeline strip (PinUI SessionList signature) */}
      {items.length > 0 && (
        <div aria-hidden="true" className="mt-4 flex gap-1">
          {items.slice(0, 8).map((item, idx) => (
            <span
              key={item.id}
              className={`h-1.5 flex-1 rounded-full ${
                idx === 0 ? "bg-[var(--accent)]" : "bg-[var(--signal-soft)]"
              }`}
            />
          ))}
        </div>
      )}

      {items.length === 0 ? (
        <p className="mt-4 rounded-2xl border border-dashed border-[var(--border-glass)] p-4 text-center text-xs text-[var(--fg-muted)]">
          {emptyText}
        </p>
      ) : (
        <ul className="mt-4 space-y-2">
          {items.map((item, idx) => (
            <motion.li
              key={item.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.04 }}
            >
              {item.onClick ? (
                <button
                  type="button"
                  onClick={item.onClick}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--accent)]"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[var(--fg)]">
                      {item.title}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-[var(--fg-muted)]">
                      {item.meta}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-[var(--border-glass)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent)] tabular-nums">
                    {item.badge}
                  </span>
                </button>
              ) : (
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[var(--fg)]">
                      {item.title}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-[var(--fg-muted)]">
                      {item.meta}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-[var(--border-glass)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent)] tabular-nums">
                    {item.badge}
                  </span>
                </div>
              )}
            </motion.li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default SessionList;
