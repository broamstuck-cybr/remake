import { useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "@phosphor-icons/react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";

export interface PrismaCourseCard {
  num: string;
  title: string;
  summary: string;
  checklist: string[];
  to: string;
  cta: string;
}

export interface PrismaCourseTheaterProps {
  kicker?: string;
  title: string;
  narrative: string;
  cards: PrismaCourseCard[];
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

function WordsPullUp({ text, className = "" }: { text: string; className?: string }) {
  const words = text.trim().split(/\s+/);
  return (
    <span className={`inline-flex flex-wrap gap-x-[0.26em] gap-y-1 leading-[1.2] ${className}`}>
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          className="inline-block"
          initial={{ y: 6, opacity: 0.92 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.22, ease: EASE_OUT, delay: Math.min(idx * 0.015, 0.08) }}
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}

function ScrollWord({
  word,
  index,
  total,
  progress,
}: {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const start = (index / Math.max(1, total)) * 0.8;
  const end = Math.min(1, start + 0.22);
  const opacity = useTransform(progress, [start, end], [0.68, 1]);
  return (
    <motion.span style={{ opacity }} className="inline-block">
      {word}
    </motion.span>
  );
}

/**
 * PrismaCourseTheater
 * Ported & adapted from MotionSites `prisma-landing`:
 * - `WordsPullUp` staggered title reveal
 * - Scroll-linked progressive word opacity narrative (`useScroll` + `useTransform`)
 * - 4 numbered checklist cards with trailing icon-circle CTA pills
 */
export function PrismaCourseTheater({
  kicker,
  title,
  narrative,
  cards,
}: PrismaCourseTheaterProps) {
  const narrativeRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: narrativeRef,
    offset: ["start 0.85", "end 0.35"],
  });
  const narrativeWords = narrative.trim().split(/\s+/);

  return (
    <section
      aria-label={kicker ?? title}
      className="relative mx-auto w-full max-w-7xl py-8"
    >
      <div className="glass-tray">
        <div className="glass-core liquid-glass p-6 md:p-10 lg:p-12">
          {/* Header with WordsPullUp */}
          <div className="max-w-3xl">
            {kicker && (
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
                {kicker}
              </p>
            )}
            <h2 className="font-display-serif mt-3 text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl lg:text-5xl">
              <WordsPullUp text={title} />
            </h2>
          </div>

          {/* Scroll-linked word opacity narrative */}
          <div ref={narrativeRef} className="mt-6 border-b border-[var(--border)] pb-8">
            <p className="flex max-w-[68ch] flex-wrap gap-x-[0.3em] gap-y-1 text-base leading-relaxed text-[var(--fg)] md:text-lg">
              {narrativeWords.map((word, idx) => (
                <ScrollWord
                  key={`${word}-${idx}`}
                  word={word}
                  index={idx}
                  total={narrativeWords.length}
                  progress={scrollYProgress}
                />
              ))}
            </p>
          </div>

          {/* 4 Numbered Checklist Cards */}
          <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {cards.map((card, idx) => (
              <motion.article
                key={card.num}
                initial={{ opacity: 0, scale: 0.96, y: 18 }}
                whileInView={{ opacity: 1, scale: 1, y: 0 }}
                viewport={{ once: true, margin: "-60px" }}
                transition={{ duration: 0.65, ease: EASE_OUT, delay: idx * 0.1 }}
                className="liquid-glass glass-refract-card flex h-full flex-col justify-between rounded-2xl p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border-glass)] bg-[var(--accent-soft)] font-mono text-xs font-bold text-[var(--accent)] tabular-nums">
                      {card.num}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-bold tracking-tight text-[var(--fg)]">
                    {card.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--fg-muted)]">
                    {card.summary}
                  </p>

                  <ul className="mt-4 space-y-2">
                    {card.checklist.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-[var(--fg-muted)]">
                        <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--signal-soft)] text-[var(--signal)]">
                          <Check size={10} weight="bold" />
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={card.to}
                  className="group mt-6 inline-flex items-center justify-between gap-2 rounded-full border border-[var(--border-glass)] bg-[var(--surface-raised)] py-1.5 pr-1.5 pl-4 text-xs font-semibold text-[var(--fg)] transition-all duration-300 hover:border-[var(--accent)] hover:gap-3"
                >
                  <span>{card.cta}</span>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)] transition-transform duration-300 group-hover:scale-110"
                  >
                    <ArrowRight size={14} weight="bold" className="-rotate-45" />
                  </span>
                </Link>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
