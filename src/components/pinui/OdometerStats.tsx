import { useEffect, useRef, useState } from "react";
import { motion, useInView } from "motion/react";

/**
 * Ported & adapted from PinUI `odometer-pricing/OdometerPricing.tsx` (MIT):
 * Rolling digit odometer counters using spring-driven 0-9 strips per place value.
 */
export interface OdometerStatItem {
  label: string;
  value: number;
  suffix?: string;
}

export interface OdometerStatsProps {
  items: OdometerStatItem[];
  title?: string;
  subtitle?: string;
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function DigitWheel({ digit, delay, active }: { digit: number; delay: number; active: boolean }) {
  const target = active ? digit : 0;
  return (
    <span
      className="inline-block h-[1em] overflow-hidden align-top"
      style={{
        WebkitMaskImage: "linear-gradient(180deg, transparent 0, #000 10%, #000 90%, transparent 100%)",
        maskImage: "linear-gradient(180deg, transparent 0, #000 10%, #000 90%, transparent 100%)",
      }}
    >
      <motion.span
        className="flex flex-col will-change-transform"
        initial={false}
        animate={{ y: `${-target}em` }}
        transition={{ type: "spring", visualDuration: 0.85, bounce: 0.16, delay }}
      >
        {DIGITS.map((n) => (
          <span key={n} className="block h-[1em] leading-none">
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export function OdometerStats({ items, title, subtitle }: OdometerStatsProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [armed, setArmed] = useState(false);

  useEffect(() => {
    if (inView) setArmed(true);
  }, [inView]);

  return (
    <section ref={ref} aria-label={title ?? "Thống kê nền tảng"} className="mx-auto w-full max-w-7xl py-4">
      {(title || subtitle) && (
        <div className="mb-5">
          {title && <h2 className="font-display-serif text-2xl font-semibold text-[var(--fg)] md:text-3xl">{title}</h2>}
          {subtitle && <p className="mt-1 text-sm text-[var(--fg-muted)]">{subtitle}</p>}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {items.map((item, idx) => {
          const chars = String(Math.max(0, Math.round(item.value))).split("");
          return (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 16 }}
              animate={armed ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.55, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="liquid-glass glass-refract-card rounded-2xl p-5"
            >
              <div
                className="tabular-nums flex items-baseline gap-0.5 text-3xl leading-none font-bold tracking-tight text-[var(--fg)] sm:text-4xl"
                aria-label={`${item.value}${item.suffix ?? ""} ${item.label}`}
              >
                <span className="inline-flex" aria-hidden="true">
                  {chars.map((ch, ci) => {
                    const num = Number(ch);
                    if (Number.isNaN(num)) return <span key={ci}>{ch}</span>;
                    return (
                      <DigitWheel
                        key={`${chars.length - ci}`}
                        digit={num}
                        delay={idx * 0.08 + ci * 0.06}
                        active={armed}
                      />
                    );
                  })}
                </span>
                {item.suffix && (
                  <span className="text-xl font-semibold text-[var(--accent)] sm:text-2xl">
                    {item.suffix}
                  </span>
                )}
              </div>
              <p className="mt-2.5 text-xs font-medium text-[var(--fg-muted)] sm:text-sm">{item.label}</p>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}

export default OdometerStats;
