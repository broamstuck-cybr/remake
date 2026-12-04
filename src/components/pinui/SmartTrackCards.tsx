import { useId, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, MotionConfig, type Variants } from "motion/react";
import "./smart-pricing.css";

/**
 * Smart Track Cards — ported verbatim from PinUI `blocx/smart-pricing/SmartPricing.tsx` (MIT).
 *
 * Lime cards with dark-forest geometric corner shapes, spring toggle switch,
 * animated blur-roll transitions, and bottom-swelling CTA buttons.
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

type PaceMode = "standard" | "intensive";

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const rise: Variants = {
  hidden: { opacity: 0, y: 22, filter: "blur(8px)" },
  show: (delay: number) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.85, ease: EASE_OUT, delay },
  }),
};

function KnobSvg({ filterId }: { filterId: string }) {
  return (
    <svg className="sp__knob" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <g filter={`url(#${filterId})`}>
        <circle cx="12" cy="12" r="12" fill="#325832" />
      </g>
      <defs>
        <filter id={filterId} x="0" y="-2" width="24" height="26" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend mode="normal" in="SourceGraphic" in2="BackgroundImageFix" result="shape" />
          <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha" />
          <feOffset dy="-4" />
          <feGaussianBlur stdDeviation="1" />
          <feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
          <feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.25 0" />
          <feBlend mode="normal" in2="shape" result="effect1_innerShadow" />
        </filter>
      </defs>
    </svg>
  );
}

function CornerShape({ variant }: { variant: 0 | 1 | 2 }) {
  if (variant === 0) {
    return (
      <svg className="sp__shape" width="123.703" height="118.266" viewBox="0 0 123.703 118.266" fill="none" aria-hidden="true">
        <path
          d="M123.703 51.9688C123.703 60.8053 116.54 67.9688 107.703 67.9688H83.9688C75.1322 67.9688 67.9688 75.1322 67.9688 83.9687V102.266C67.9688 111.102 60.8053 118.266 51.9687 118.266H16C7.16344 118.266 0 111.102 0 102.266V66.2969C0 57.4603 7.16344 50.2969 16 50.2969H39.7344C48.5709 50.2969 55.7344 43.1334 55.7344 34.2969V16C55.7344 7.16345 62.8978 0 71.7344 0H107.703C116.54 0 123.703 7.16344 123.703 16V51.9688Z"
          fill="#325832"
        />
      </svg>
    );
  }
  if (variant === 1) {
    return (
      <svg className="sp__shape" width="123.703" height="174" viewBox="0 0 123.703 174" fill="none" aria-hidden="true">
        <path
          d="M123.703 51.9688C123.703 60.8053 116.54 67.9688 107.703 67.9688H83.9688C75.1322 67.9688 67.9688 75.1322 67.9688 83.9688V90.0313C67.9688 98.8678 75.1322 106.031 83.9687 106.031H107.703C116.54 106.031 123.703 113.195 123.703 122.031V158C123.703 166.837 116.54 174 107.703 174H71.7344C62.8978 174 55.7344 166.837 55.7344 158V134.266C55.7344 125.429 48.5709 118.266 39.7344 118.266H16C7.16345 118.266 0 111.102 0 102.266V66.2969C0 57.4603 7.16344 50.2969 16 50.2969H39.7344C48.5709 50.2969 55.7344 43.1334 55.7344 34.2969V16C55.7344 7.16345 62.8978 0 71.7344 0H107.703C116.54 0 123.703 7.16344 123.703 16V51.9688Z"
          fill="#325832"
        />
      </svg>
    );
  }
  return (
    <svg className="sp__shape sp__shape--flip" width="139.305" height="175.684" viewBox="0 0 139.305 175.684" fill="none" aria-hidden="true">
      <path
        d="M64.6836 14.1426C64.6836 21.9533 71.0154 28.2852 78.8262 28.2852H112.367C121.204 28.2852 128.367 35.4486 128.367 44.2852V76.9688C128.367 85.8053 121.204 92.9688 112.367 92.9688H86.6367C81.6575 92.9688 77.6211 97.0052 77.6211 101.984C77.6211 106.964 81.6575 111 86.6367 111H123.305C132.141 111 139.305 118.163 139.305 127V159.684C139.305 168.52 132.141 175.684 123.305 175.684H86.1367C79.7768 175.684 74.6211 170.528 74.6211 164.168C74.6211 157.808 69.4654 152.652 63.1055 152.652H28.9375C20.1009 152.652 12.9375 145.489 12.9375 136.652V103.969C12.9375 95.1322 20.1009 87.9688 28.9375 87.9688H52.041C58.471 87.9688 63.6836 82.7562 63.6836 76.3262C63.6836 69.8962 58.471 64.6836 52.041 64.6836H16C7.16344 64.6836 0 57.5201 0 48.6836V16C0 7.16344 7.16344 0 16 0H50.541C58.3517 0 64.6836 6.33185 64.6836 14.1426Z"
        fill="#325832"
      />
    </svg>
  );
}

export function SmartTrackCards({
  tracks,
  title = "Chọn lộ trình học phù hợp",
}: SmartTrackCardsProps) {
  const uid = useId().replace(/:/g, "");
  const [pace, setPace] = useState<PaceMode>("standard");
  const intensive = pace === "intensive";

  return (
    <MotionConfig reducedMotion="user">
      <div className="sp-page">
        <section className="sp" aria-label={title}>
          <header className="sp__head">
            <motion.h2 className="sp__title" variants={rise} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-40px" }} custom={0.05}>
              {title}
            </motion.h2>
          </header>

          <motion.div className="sp__billing" variants={rise} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-40px" }} custom={0.14}>
            <button
              type="button"
              className={`sp__period${intensive ? "" : " is-on"}`}
              onClick={() => setPace("standard")}
              aria-pressed={!intensive}
            >
              Chuẩn GDPT
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={intensive}
              aria-label="Chuyển nhịp độ tăng tốc"
              className="sp__switch"
              onClick={() => setPace(intensive ? "standard" : "intensive")}
            >
              <motion.span
                className="inline-block"
                animate={{ x: intensive ? 32 : 0 }}
                transition={{ type: "spring", stiffness: 520, damping: 34 }}
              >
                <KnobSvg filterId={`sp-knob-${uid}`} />
              </motion.span>
            </button>
            <button
              type="button"
              className={`sp__period${intensive ? " is-on" : ""}`}
              onClick={() => setPace("intensive")}
              aria-pressed={intensive}
            >
              Tăng tốc 8+
            </button>
            <span className="sp__sale">Mục tiêu +20%</span>
          </motion.div>

          <ul className="sp__plans">
            {tracks.map((track, i) => {
              const shapeVariant = (i % 3) as 0 | 1 | 2;
              return (
                <motion.li
                  key={track.title}
                  className={`sp__card${track.featured ? " sp__card--popular" : ""}`}
                  variants={rise}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true, margin: "-40px" }}
                  custom={0.18 + i * 0.09}
                >
                  <CornerShape variant={shapeVariant} />

                  {track.featured && (
                    <span className="sp__popular">
                      <svg width="6" height="6" viewBox="0 0 6 6" fill="none" aria-hidden="true">
                        <circle cx="3" cy="3" r="3" fill="currentColor" />
                      </svg>
                      Trọng tâm THPT
                    </span>
                  )}

                  <div className="sp__top">
                    <span className="sp__badge">{track.badge}</span>
                    <h3 className="sp__name">{track.title}</h3>
                    <p className="sp__price">
                      <span className="sp__amount" aria-live="polite">
                        <AnimatePresence mode="popLayout" initial={false}>
                          <motion.span
                            key={pace}
                            className="sp__digits"
                            initial={{ y: "60%", opacity: 0, filter: "blur(6px)" }}
                            animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                            exit={{ y: "-60%", opacity: 0, filter: "blur(6px)" }}
                            transition={{ duration: 0.45, ease: EASE_OUT }}
                          >
                            {track.target}
                          </motion.span>
                        </AnimatePresence>
                      </span>
                      <span className="sp__per">{intensive ? "· 8.5+" : "· cơ bản"}</span>
                    </p>
                  </div>

                  <ul className="sp__features">
                    {track.bullets.map((b) => (
                      <li key={b}>
                        <span aria-hidden="true">•</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  <Link className="sp__cta" to={track.to}>
                    <span className="sp__cta-roll">
                      <span className="sp__cta-label">{track.cta}</span>
                      <span className="sp__cta-label" aria-hidden="true">
                        {track.cta}
                        <svg className="sp__cta-arrow" viewBox="0 0 16 16" aria-hidden="true">
                          <path
                            d="M3 8h9m-4-4 4 4-4 4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    </span>
                  </Link>
                </motion.li>
              );
            })}
          </ul>
        </section>
      </div>
    </MotionConfig>
  );
}

export default SmartTrackCards;
