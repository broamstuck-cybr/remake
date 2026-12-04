import type { ReactNode } from "react";
import { motion } from "motion/react";

interface PlanetaryRefractionStageProps {
  kicker?: string;
  title: string;
  subtitle: string;
  badge?: string;
  children?: ReactNode;
}

/**
 * PlanetaryRefractionStage
 * Ported & adapted from MotionSites `planetary-pulse`:
 * - Uses global SVG #liquid-glass-refraction chromatic displacement filter on the focal background glow orb
 * - Double-Bezel floating liquid glass header surface framing feature pages (EduFit, Physics & Life)
 * - Cleanly degrades under prefers-reduced-motion / prefers-reduced-transparency
 */
export function PlanetaryRefractionStage({
  kicker,
  title,
  subtitle,
  badge,
  children,
}: PlanetaryRefractionStageProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      className="glass-tray relative mx-auto w-full max-w-7xl"
    >
      <div className="glass-core liquid-glass relative overflow-hidden p-6 md:p-10">
        {/* Refractive Spectral Backdrop Band (scoped single focal plane, no AI-purple slop) */}
        <div
          aria-hidden="true"
          className="refract-focal-backdrop pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full opacity-40"
          style={{
            background:
              "radial-gradient(circle at 40% 40%, var(--accent) 0%, var(--signal) 45%, transparent 72%)",
          }}
        />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              {kicker && (
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
                  {kicker}
                </span>
              )}
              {badge && (
                <span className="rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-3 py-0.5 text-xs font-medium text-[var(--signal)]">
                  {badge}
                </span>
              )}
            </div>

            <h1 className="font-display-serif mt-3 text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl lg:text-5xl">
              {title}
            </h1>
            <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-[var(--fg-muted)] md:text-base">
              {subtitle}
            </p>
          </div>

          {children && <div className="relative z-10 shrink-0">{children}</div>}
        </div>
      </div>
    </motion.section>
  );
}
