import { Link } from "react-router-dom";
import { ArrowUpRight, Pulse } from "@phosphor-icons/react";
import { motion } from "motion/react";

/**
 * Ported & adapted from PinUI `registry/presence-cards/PresenceCards.tsx` (MIT):
 * Live ecosystem room presence tiles with ambient activity pulse & instant route navigation.
 */
export interface PresenceItem {
  title: string;
  sub: string;
  metric: string;
  to: string;
}

export interface PresenceCardsProps {
  items: PresenceItem[];
}

export function PresenceCards({ items }: PresenceCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item, idx) => (
        <motion.div
          key={item.title}
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.5, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
        >
          <Link
            to={item.to}
            className="liquid-glass glass-refract-card group flex h-full flex-col justify-between rounded-2xl p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-glass)] bg-[var(--signal-soft)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--signal)]">
                <Pulse size={12} weight="bold" />
                {item.metric}
              </span>
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] transition-transform duration-300 group-hover:scale-110 group-hover:text-[var(--accent)]">
                <ArrowUpRight size={15} weight="bold" />
              </span>
            </div>

            <div className="mt-5">
              <h3 className="text-base font-bold text-[var(--fg)]">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]">{item.sub}</p>
            </div>
          </Link>
        </motion.div>
      ))}
    </div>
  );
}

export default PresenceCards;
