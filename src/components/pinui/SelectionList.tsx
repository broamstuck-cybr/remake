import { type KeyboardEvent } from "react";
import { motion } from "motion/react";

/**
 * Ported & adapted from PinUI `registry/selection-list/SelectionList.tsx` (MIT):
 * Magnetic two-half snap selector — swatch dot and label half snap together
 * with subtle recoil and clip-path accent wipe on selection.
 */
export interface SelectionListItem {
  id: string;
  label: string;
  meta?: string;
}

export interface SelectionListProps {
  items: SelectionListItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  label?: string;
}

export function SelectionList({
  items,
  selectedId,
  onSelect,
  label = "Danh sách lựa chọn",
}: SelectionListProps) {
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const step =
      e.key === "ArrowDown" || e.key === "ArrowRight"
        ? 1
        : e.key === "ArrowUp" || e.key === "ArrowLeft"
          ? -1
          : 0;
    if (!step) return;
    e.preventDefault();
    const next = items[(idx + step + items.length) % items.length];
    if (next) onSelect(next.id);
  };

  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2">
      {items.map((item, idx) => {
        const on = item.id === selectedId;
        return (
          <motion.button
            key={item.id}
            type="button"
            aria-pressed={on}
            onClick={() => onSelect(item.id)}
            onKeyDown={(e) => onKeyDown(e, idx)}
            whileTap={{ scale: 0.98 }}
            className="group flex w-full items-stretch text-left focus-visible:outline-2"
          >
            {/* Left magnetic swatch half */}
            <motion.span
              animate={{
                x: on ? 3 : 0,
                backgroundColor: on ? "var(--accent)" : "var(--surface-raised)",
              }}
              transition={{ type: "spring", stiffness: 520, damping: 26 }}
              className="flex w-11 shrink-0 items-center justify-center rounded-l-xl border border-[var(--border-glass)]"
            >
              <motion.span
                animate={{
                  scale: on ? 1.15 : 0.85,
                  backgroundColor: on ? "var(--accent-ink)" : "var(--accent)",
                }}
                transition={{ type: "spring", stiffness: 580, damping: 20 }}
                className="h-2.5 w-2.5 rounded-full"
              />
            </motion.span>

            {/* Right magnetic label half with clip-path wipe */}
            <motion.span
              animate={{ x: on ? -3 : 0 }}
              transition={{ type: "spring", stiffness: 520, damping: 26 }}
              className="relative ml-1 flex flex-1 items-center justify-between gap-3 overflow-hidden rounded-r-xl border border-[var(--border-glass)] bg-[var(--surface-glass)] px-4 py-2.5"
            >
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={{
                  clipPath: on ? "inset(0% 0% 0% 0%)" : "inset(0% 0% 0% 100%)",
                }}
                transition={{ duration: 0.34, ease: [0.32, 0.72, 0, 1] }}
                className="pointer-events-none absolute inset-0 bg-[var(--accent-soft)]"
              />
              <span
                className={`relative z-10 text-sm font-semibold transition-colors ${
                  on ? "text-[var(--accent)]" : "text-[var(--fg)]"
                }`}
              >
                {item.label}
              </span>
              {item.meta && (
                <span className="relative z-10 font-mono text-[11px] text-[var(--fg-muted)] tabular-nums">
                  {item.meta}
                </span>
              )}
            </motion.span>
          </motion.button>
        );
      })}
    </div>
  );
}

export default SelectionList;
