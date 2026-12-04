import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "@phosphor-icons/react";
import { motion } from "motion/react";

export interface InnovationCard {
  tag: string;
  title: string;
  desc: string;
  to: string;
}

export interface InnovationGlassShellProps {
  kicker?: string;
  headline: ReactNode;
  leftTitle: string;
  leftBody: string;
  rightTitle: string;
  rightBody: string;
  cards: InnovationCard[];
  asHero?: boolean;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/**
 * InnovationGlassShell
 * Ported & adapted from MotionSites `innovation-landing`:
 * - Specular-rimmed `.liquid-glass` shell framing a split philosophy divider
 * - Editorial serif headline + 2-column split with hairline divider
 * - Interactive glass feature cards with circular `ArrowUpRight` action orbs
 */
export function InnovationGlassShell({
  kicker,
  headline,
  leftTitle,
  leftBody,
  rightTitle,
  rightBody,
  cards,
  asHero = false,
}: InnovationGlassShellProps) {
  const Heading = asHero ? "h1" : "h2";
  return (
    <section
      aria-label={kicker ?? "Định hướng đổi mới"}
      className="relative mx-auto w-full max-w-7xl py-8"
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.75, ease: EASE_OUT }}
        className="glass-tray"
      >
        <div className="glass-core liquid-glass p-6 md:p-10 lg:p-12">
          {/* Header block */}
          <div className="max-w-4xl">
            {kicker && (
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
                {kicker}
              </p>
            )}
            <Heading className="font-display-serif mt-3 text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl lg:text-5xl">
              {headline}
            </Heading>
          </div>

          {/* Philosophy two-column split with divider */}
          <div className="mt-8 grid grid-cols-1 gap-8 border-t border-[var(--border)] pt-8 md:grid-cols-2 md:gap-0">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.65, ease: EASE_OUT, delay: 0.08 }}
              className="md:border-r md:border-[var(--border)] md:pr-8"
            >
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--fg-dim)]">
                {leftTitle}
              </span>
              <p className="mt-3 max-w-[48ch] text-sm leading-relaxed text-[var(--fg-muted)] md:text-base">
                {leftBody}
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.65, ease: EASE_OUT, delay: 0.14 }}
              className="border-t border-[var(--border)] pt-6 md:border-t-0 md:pt-0 md:pl-8"
            >
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--fg-dim)]">
                {rightTitle}
              </span>
              <p className="mt-3 max-w-[48ch] text-sm leading-relaxed text-[var(--fg-muted)] md:text-base">
                {rightBody}
              </p>
            </motion.div>
          </div>

          {/* Service / pillar cards with circular ArrowUpRight triggers */}
          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
            {cards.map((card, idx) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.65, ease: EASE_OUT, delay: 0.12 * idx }}
              >
                <Link
                  to={card.to}
                  className="liquid-glass glass-refract-card group flex h-full flex-col justify-between rounded-2xl p-6 transition-transform duration-300 hover:-translate-y-0.5"
                >
                  <div className="flex items-start justify-between gap-4">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--signal)]">
                      {card.tag}
                    </span>
                    <span
                      aria-hidden="true"
                      className="liquid-glass inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--fg)] transition-transform duration-300 group-hover:scale-110 group-hover:text-[var(--accent)]"
                    >
                      <ArrowUpRight size={18} weight="bold" />
                    </span>
                  </div>

                  <div className="mt-6">
                    <h3 className="text-xl font-bold tracking-tight text-[var(--fg)] md:text-2xl">
                      {card.title}
                    </h3>
                    <p className="mt-2 max-w-[50ch] text-sm leading-relaxed text-[var(--fg-muted)]">
                      {card.desc}
                    </p>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
