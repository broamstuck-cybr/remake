import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "@phosphor-icons/react";
import { motion } from "motion/react";

/**
 * Ported & adapted from PinUI `orbit-hero/OrbitHero.tsx` (MIT):
 * Centered 3D Ecosystem showcase intro + welcome headline + bracket chapter indicator.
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
  stageFirst?: boolean;
  onCtaClick?: () => void;
  children?: ReactNode;
}

const EASE_OUT = [0.16, 1, 0.36, 1] as const;

const DEFAULT_HEADLINE: { text: string; serif?: boolean; breakAfter?: boolean }[] = [
  { text: "Học", serif: true },
  { text: "Tương tác" },
  { text: "Mở", breakAfter: true },
  { text: "Tư duy" },
  { text: "Khoa học", serif: true },
];

const DEFAULT_SECTIONS: OrbitSectionLink[] = [
  { label: "01 Vũ trụ 3D", targetId: "story-intro" },
  { label: "02 Lộ trình lớp", targetId: "story-levels" },
  { label: "03 Phòng thực hành", targetId: "story-rooms" },
  { label: "04 Luyện thi & AI", targetId: "story-mastery" },
  { label: "05 Vào học ngay", targetId: "story-launch" },
];

export function OrbitHero({
  kicker = "TeenSchools · Nền tảng STEM & Hướng nghiệp",
  headline = DEFAULT_HEADLINE,
  sections = DEFAULT_SECTIONS,
  ctaLabel = "Vào phòng học",
  ctaTo = "/phong-hoc",
  stageFirst = true,
  onCtaClick,
  children,
}: OrbitHeroProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    const onDone = () => setIntroDone(true);
    window.addEventListener("ts:solar-intro-done", onDone);
    const fallback = window.setTimeout(() => setIntroDone(true), 2100);
    return () => {
      window.removeEventListener("ts:solar-intro-done", onDone);
      window.clearTimeout(fallback);
    };
  }, []);

  const handleSection = (idx: number, item: OrbitSectionLink) => {
    setActiveIdx(idx);
    if (item.targetId) {
      document.getElementById(item.targetId)?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const greetingBlock = (
    <motion.div
      initial={{ opacity: 0.72, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.75, ease: EASE_OUT, delay: introDone ? 0 : 0.2 }}
      className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end"
    >
      <div className="max-w-3xl">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
          {kicker}
        </p>

        <h1 className="mt-3 text-3xl leading-[1.12] font-bold tracking-tight text-[var(--fg)] sm:text-4xl lg:text-5xl">
          {headline.map((w, i) => (
            <span key={`${w.text}-${i}`} className="inline">
              <motion.span
                initial={{ opacity: 0.85, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE_OUT, delay: Math.min(i * 0.04, 0.2) }}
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

        <div className="mt-5 flex flex-wrap items-center gap-3">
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
        </div>
      </div>

      {/* Bracket Chapter Indicator */}
      <nav aria-label="Điều hướng chương trang chủ" className="shrink-0">
        <ul className="flex flex-wrap gap-x-3 gap-y-1.5 lg:flex-col lg:items-end lg:gap-1.5">
          {sections.map((item, i) => {
            const isActive = activeIdx === i;
            const inner = (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap sm:text-sm">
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
                    className="inline-flex min-h-[34px] items-center rounded-lg px-2 py-0.5 transition-colors"
                  >
                    {inner}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSection(i, item)}
                    className="inline-flex min-h-[34px] items-center rounded-lg px-2 py-0.5 transition-colors"
                  >
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
    </motion.div>
  );

  return (
    <section
      aria-label="Không gian quỹ đạo tri thức"
      className="relative mx-auto w-full max-w-7xl pt-1 pb-2"
    >
      <div className="glass-tray">
        <div className="glass-core liquid-glass relative overflow-hidden p-4 md:p-6">
          {stageFirst && children ? (
            <>
              <div>{children}</div>
              <div className="mt-4 border-t border-[var(--border)] pt-4">{greetingBlock}</div>
            </>
          ) : (
            <>
              {greetingBlock}
              {children && <div className="mt-6">{children}</div>}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default OrbitHero;
