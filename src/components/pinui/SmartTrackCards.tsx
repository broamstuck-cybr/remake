import { Link } from "react-router-dom";
import { ArrowRight, Check } from "@phosphor-icons/react";
import { motion } from "motion/react";

/**
 * Ported & adapted from PinUI `smart-pricing/SmartPricing.tsx` (MIT):
 * Goal-track comparison glass cards with rolling-label CTA hover effect and geometric corner accents.
 */
export interface SmartTrackItem {
  badge: string;
  title: string;
  target: string;
  bullets: string[];
  to: string;
  cta: string;
  featured?: boolean;
}

export interface SmartTrackCardsProps {
  tracks: SmartTrackItem[];
  title?: string;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

export function SmartTrackCards({ tracks, title }: SmartTrackCardsProps) {
  return (
    <section aria-label={title ?? "Lộ trình mục tiêu"} className="mx-auto w-full max-w-7xl py-4">
      {title && (
        <h2 className="font-display-serif mb-6 text-2xl font-semibold text-[var(--fg)] md:text-3xl">
          {title}
        </h2>
      )}

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {tracks.map((track, idx) => (
          <motion.article
            key={track.title}
            initial={{ opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.7, ease: EASE_OUT, delay: idx * 0.1 }}
            className={`liquid-glass glass-refract-card relative flex flex-col justify-between rounded-3xl p-6 ${
              track.featured ? "border-[var(--accent)] bg-[var(--surface-raised)]" : ""
            }`}
          >
            {/* Geometric corner ornament */}
            <svg
              aria-hidden="true"
              viewBox="0 0 88 88"
              className="pointer-events-none absolute top-3 right-3 h-16 w-16 opacity-20"
            >
              <circle cx="58" cy="30" r="24" fill="none" stroke={track.featured ? "var(--accent)" : "var(--signal)"} strokeWidth="2" />
              <circle cx="58" cy="30" r="10" fill={track.featured ? "var(--accent)" : "var(--signal)"} />
            </svg>

            <div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-semibold ${
                  track.featured
                    ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "border border-[var(--border-glass)] bg-[var(--surface)] text-[var(--signal)]"
                }`}
              >
                {track.badge}
              </span>

              <h3 className="mt-4 text-xl font-bold tracking-tight text-[var(--fg)]">
                {track.title}
              </h3>
              <p className="mt-1 font-mono text-2xl font-bold text-[var(--accent)] tabular-nums">
                {track.target}
              </p>

              <ul className="mt-5 space-y-2.5 border-t border-[var(--border)] pt-5">
                {track.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2.5 text-sm text-[var(--fg-muted)]">
                    <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Check size={10} weight="bold" />
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              to={track.to}
              className={`group mt-7 inline-flex h-12 w-full items-center justify-center overflow-hidden rounded-full text-sm font-semibold transition-transform active:scale-[0.98] ${
                track.featured
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "border border-[var(--border-glass)] bg-[var(--surface-raised)] text-[var(--fg)] hover:border-[var(--accent)]"
              }`}
            >
              <span className="relative grid h-[1.35em] overflow-hidden leading-[1.35]">
                <span className="inline-flex items-center justify-center gap-2 transition-transform duration-300 ease-out group-hover:-translate-y-[110%]">
                  {track.cta}
                </span>
                <span
                  aria-hidden="true"
                  className="inline-flex translate-y-[110%] items-center justify-center gap-2 transition-transform duration-300 ease-out group-hover:translate-y-0"
                >
                  {track.cta}
                  <ArrowRight size={15} weight="bold" />
                </span>
              </span>
            </Link>
          </motion.article>
        ))}
      </div>
    </section>
  );
}

export default SmartTrackCards;
