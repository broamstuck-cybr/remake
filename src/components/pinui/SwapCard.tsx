import { useState, type ReactNode } from "react";
import { ArrowsClockwise } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";

/**
 * Ported & adapted from PinUI `registry/swap-card/SwapCard.tsx` (MIT):
 * Interactive front/back flip-swap liquid-glass card with spring transition.
 */
export interface SwapCardProps {
  front: ReactNode;
  back: ReactNode;
  className?: string;
}

export function SwapCard({ front, back, className = "" }: SwapCardProps) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={flipped}
      aria-label="Lật thẻ xem mặt sau"
      onClick={() => setFlipped((v) => !v)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setFlipped((v) => !v);
        }
      }}
      className={`liquid-glass glass-refract-card group relative cursor-pointer rounded-3xl p-5 select-none ${className}`}
    >
      <span
        aria-hidden="true"
        className="absolute top-3.5 right-3.5 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-glass)] bg-[var(--surface)] text-[var(--fg-muted)] transition-transform duration-300 group-hover:rotate-180 group-hover:text-[var(--accent)]"
      >
        <ArrowsClockwise size={15} weight="bold" />
      </span>

      <AnimatePresence mode="wait" initial={false}>
        {!flipped ? (
          <motion.div
            key="front"
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: "spring", visualDuration: 0.32, bounce: 0.12 }}
          >
            {front}
          </motion.div>
        ) : (
          <motion.div
            key="back"
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: "spring", visualDuration: 0.32, bounce: 0.12 }}
          >
            {back}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default SwapCard;
