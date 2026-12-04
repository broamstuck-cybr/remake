import type { ReactNode } from "react";
import { motion } from "motion/react";

/**
 * Ported & adapted from PinUI `storybook-hero/StorybookHero.tsx` (MIT):
 * Two-tier display header with masked word-by-word rise animation and warm editorial framing.
 */
export interface StorybookHeroProps {
  kicker?: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function StorybookHero({ kicker, title, subtitle, children }: StorybookHeroProps) {
  const words = title.trim().split(/\s+/);

  return (
    <section aria-label={title} className="relative mx-auto w-full max-w-7xl py-6">
      <div className="glass-tray">
        <div className="glass-core liquid-glass relative overflow-hidden p-6 md:p-10">
          {/* Subtle warm radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full opacity-35"
            style={{
              background: "radial-gradient(closest-side, var(--accent-soft), transparent)",
            }}
          />

          <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              {kicker && (
                <motion.p
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: EASE_OUT }}
                  className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]"
                >
                  {kicker}
                </motion.p>
              )}

              <h1 className="font-display-serif mt-3 flex flex-wrap gap-x-[0.25em] gap-y-1 text-3xl leading-[1.2] font-semibold tracking-tight text-[var(--fg)] sm:text-4xl lg:text-5xl">
                {words.map((w, i) => (
                  <motion.span
                    key={`${w}-${i}`}
                    className="inline-block"
                    initial={{ opacity: 0.92, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22, ease: EASE_OUT, delay: Math.min(i * 0.015, 0.08) }}
                  >
                    {w}
                  </motion.span>
                ))}
              </h1>

              {subtitle && (
                <motion.p
                  initial={{ opacity: 0.9, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: EASE_OUT, delay: 0.06 }}
                  className="mt-3 max-w-[60ch] text-sm leading-relaxed text-[var(--fg-muted)] md:text-base"
                >
                  {subtitle}
                </motion.p>
              )}
            </div>

            {children && <div className="relative z-10 shrink-0">{children}</div>}
          </div>
        </div>
      </div>
    </section>
  );
}

export default StorybookHero;
