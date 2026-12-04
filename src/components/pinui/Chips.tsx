import { motion } from "motion/react";

/**
 * Ported & adapted from PinUI `registry/chips/Chips.tsx` (MIT):
 * Tactile 3D extruded filter chips with spring press depth (`--lift`),
 * subtle ground shadow compression, and active inversion.
 */
export interface ChipItem {
  id: string;
  label: string;
  count?: number;
}

export interface ChipsProps {
  items: ChipItem[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
}

export function Chips({
  items,
  value,
  onChange,
  ariaLabel = "Bộ lọc nhanh",
}: ChipsProps) {
  return (
    <div
      role="listbox"
      aria-label={ariaLabel}
      className="flex flex-wrap items-center gap-2.5 py-1"
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <motion.button
            key={item.id}
            type="button"
            role="option"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            initial={false}
            animate={{
              y: active ? 2 : 0,
              scale: active ? 0.99 : 1,
            }}
            whileHover={active ? undefined : { y: -2 }}
            whileTap={{ y: 3, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 620, damping: 28 }}
            className={`relative inline-flex min-h-[38px] items-center gap-2 rounded-2xl border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              active
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] shadow-[0_2px_0_0_var(--border-glass)]"
                : "border-[var(--border-glass)] bg-[var(--surface-raised)] text-[var(--fg)] shadow-[0_4px_0_0_var(--border)] hover:border-[var(--accent)]"
            }`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${
                active ? "bg-[var(--accent-ink)]" : "bg-[var(--accent)]"
              }`}
            />
            <span>{item.label}</span>
            {typeof item.count === "number" && (
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                  active
                    ? "bg-black/15 text-[var(--accent-ink)]"
                    : "bg-[var(--surface)] text-[var(--fg-muted)]"
                }`}
              >
                {item.count}
              </span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}

export default Chips;
