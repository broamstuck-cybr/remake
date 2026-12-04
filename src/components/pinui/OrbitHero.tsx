import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "@phosphor-icons/react";
import { motion } from "motion/react";

/**
 * Ported & adapted from PinUI `orbit-hero/OrbitHero.tsx` (MIT):
 * Orbital animated word-by-word headline + bracket section indicator
 * + Enter Orbit CTA framing children / SolarSystemBridge.
 */
export interface OrbitSectionLink {
  label: string;
  targetId?: string;
  to?: string;
}

export interface OrbitHeroProps {
  kicker?: string;
  headline?: { text: string; serif?: boolean; breakAfter?: boolean }[];
  sections?: OrbitSectionLink[];
  ctaLabel?: string;
  ctaTo?: string;
  onCtaClick?: () => void;
  children?: ReactNode;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const DEFAULT_HEADLINE: { text: string; serif?: boolean; breakAfter?: boolean }[] = [
  { text: "Khám", serif: true },
  { text: "phá" },
  { text: "Vũ trụ", breakAfter: true },
  { text: "Tri thức" },
  { text: "Tương tác" },
];

const DEFAULT_SECTIONS: OrbitSectionLink[] = [
  { label: "Hệ Mặt Trời 3D", targetId: "solar-stage" },
  { label: "8 Phòng học", targetId: "rooms-wall" },
  { label: "Mô phỏng Vật lí", to: "/phong-mo-phong" },
  { label: "Khoá Python", to: "/khoa-hoc/python" },
  { label: "EduFit AI", to: "/edufit" },
];

export function OrbitHero({
  kicker = "Không cần cài đặt · Học trực tiếp trên trình duyệt",
  headline = DEFAULT_HEADLINE,
  sections = DEFAULT_SECTIONS,
  ctaLabel = "Khám phá quỹ đạo",
  ctaTo = "/phong-hoc",
  onCtaClick,
  children,
}: OrbitHeroProps) {
  const [activeIdx, setActiveIdx] = useState(0);

  const handleSection = (idx: number, item: OrbitSectionLink) => {
    setActiveIdx(idx);
    if (item.targetId) {
      document.getElementById(item.targetId)?.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section
      aria-label="Không gian quỹ đạo tri thức"
      className="relative mx-auto w-full max-w-7xl pt-4 pb-8"
    >
      <div className="glass-tray">
        <div className="glass-core liquid-glass relative overflow-hidden p-6 md:p-10">
          {/* Top split: Headline + Bracket section nav */}
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-start">
            <div className="max-w-3xl">
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: EASE_OUT }}
                className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]"
              >
                {kicker}
              </motion.p>

              <h1 className="mt-4 text-4xl leading-[1.08] font-bold tracking-tight text-[var(--fg)] sm:text-5xl lg:text-6xl">
                {headline.map((w, i) => (
                  <span key={`${w.text}-${i}`} className="inline">
                    <motion.span
                      initial={{ opacity: 0, y: 16, filter: "blur(8px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      transition={{ duration: 0.85, ease: EASE_OUT, delay: 0.12 + i * 0.07 }}
                      className={`inline-block ${
                        w.serif ? "font-display-serif italic font-semibold text-[var(--accent)]" : ""
                      }`}
                    >
                      {w.text}
                    </motion.span>{" "}
                    {w.breakAfter && <br className="hidden sm:inline" />}
                  </span>
                ))}
              </h1>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: EASE_OUT, delay: 0.45 }}
                className="mt-6 flex flex-wrap items-center gap-3"
              >
                {onCtaClick ? (
                  <button
                    type="button"
                    onClick={onCtaClick}
                    className="btn-glass btn-glass-accent group"
                  >
                    <span>{ctaLabel}</span>
                    <ArrowRight size={16} weight="bold" className="transition-transform group-hover:translate-x-0.5" />
                  </button>
                ) : (
                  <Link to={ctaTo} className="btn-glass btn-glass-accent group">
                    <span>{ctaLabel}</span>
                    <ArrowRight size={16} weight="bold" className="transition-transform group-hover:translate-x-0.5" />
                  </Link>
                )}
              </motion.div>
            </div>

            {/* Vertical Bracket Section Indicator (PinUI OrbitHero signature) */}
            <nav aria-label="Điều hướng quỹ đạo" className="shrink-0">
              <ul className="flex flex-wrap gap-2 lg:flex-col lg:items-end lg:gap-2.5">
                {sections.map((item, i) => {
                  const isActive = activeIdx === i;
                  const inner = (
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium">
                      {isActive && (
                        <motion.span
                          layoutId="orbit-br-l"
                          className="font-mono text-[var(--accent)]"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        >
                          [
                        </motion.span>
                      )}
                      <span className={isActive ? "text-[var(--fg)]" : "text-[var(--fg-muted)] hover:text-[var(--fg)]"}>
                        {item.label}
                      </span>
                      {isActive && (
                        <motion.span
                          layoutId="orbit-br-r"
                          className="font-mono text-[var(--accent)]"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        >
                          ]
                        </motion.span>
                      )}
                    </span>
                  );

                  return (
                    <li key={item.label}>
                      {item.to ? (
                        <Link
                          to={item.to}
                          onMouseEnter={() => setActiveIdx(i)}
                          className="inline-flex min-h-[36px] items-center rounded-lg px-2 py-1 transition-colors"
                        >
                          {inner}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleSection(i, item)}
                          className="inline-flex min-h-[36px] items-center rounded-lg px-2 py-1 transition-colors"
                        >
                          {inner}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          {/* Framed Interactive Children (e.g. SolarSystemBridge) */}
          {children && <div className="mt-8">{children}</div>}
        </div>
      </div>
    </section>
  );
}

export default OrbitHero;
