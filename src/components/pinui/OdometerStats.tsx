import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useInView, type Variants } from "motion/react";
import "./odometer-pricing.css";

/**
 * Odometer Stats — ported verbatim from PinUI `blocx/odometer-pricing/OdometerPricing.tsx` (MIT).
 *
 * Preserves the exact digit-by-digit rolling odometer wheels (`DigitWheel`),
 * SVG `GrowthGlow` fractal-noise + discrete grain filter, mouse specular `CursorTrail`,
 * and spring-driven mode toggle (`BillingToggle`).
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

type ViewMode = "current" | "expanded";

interface StatCardMeta {
  badge: string;
  to: string;
  cta: string;
  unit: string;
  highlights: string[];
  popular?: boolean;
  growthFactor: number;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const CARD_META_PRESETS: StatCardMeta[] = [
  {
    badge: "Trực quan",
    to: "/phong-mo-phong",
    cta: "Mở phòng 3D",
    unit: "mô phỏng",
    highlights: ["Cơ · Quang · Điện · Hạt nhân", "Điều chỉnh tham số trực tiếp"],
    growthFactor: 1.25,
  },
  {
    badge: "Nổi bật",
    to: "/phong-thi",
    cta: "Vào phòng thi",
    unit: "câu chuẩn",
    highlights: ["Bám sát GDPT 2018", "Chấm điểm thang 10 tức thì"],
    popular: true,
    growthFactor: 1.4,
  },
  {
    badge: "Học liệu",
    to: "/kho-tai-lieu",
    cta: "Xem kho tài liệu",
    unit: "chuyên đề",
    highlights: ["Toán · Vật lí · Tin học Python", "Tổng hợp trọng tâm 3 cấp"],
    growthFactor: 1.15,
  },
  {
    badge: "Hướng nghiệp",
    to: "/edufit",
    cta: "Khám phá EduFit",
    unit: "trường ĐH",
    highlights: ["Đối chiếu tổ hợp môn & học bạ", "Gợi ý ngành phù hợp năng lực"],
    growthFactor: 1.2,
  },
];

/* ---------- entrance choreography ---------- */

const rise: Variants = {
  hidden: { opacity: 0, y: 18, filter: "blur(8px)" },
  show: (delay: number = 0) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.9, ease: EASE_OUT, delay },
  }),
};

const cardIn: Variants = {
  hidden: { opacity: 0, y: 36 },
  show: (delay: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.95, ease: EASE_OUT, delay },
  }),
};

const featureIn: Variants = {
  hidden: { opacity: 0, x: -8 },
  show: (delay: number) => ({
    opacity: 1,
    x: 0,
    transition: { duration: 0.55, ease: EASE_OUT, delay },
  }),
};

/* ---------- pieces ---------- */

function Tick() {
  return (
    <svg className="op-plan__tick" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2Zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8Zm4.59-12.42L10 14.17l-2.59-2.58L6 13l4 4 8-8-1.41-1.42Z" />
    </svg>
  );
}

/** Blurred blue ellipse with white grain — straight from PinUI GrowthGlow SVG filter. */
function GrowthGlow({ filterId }: { filterId: string }) {
  return (
    <svg className="op-plan__glow" viewBox="0 0 866 893" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <filter id={filterId} x="0" y="0" width="866" height="893" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="75" result="blur" />
          <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="3" seed="2227" stitchTiles="stitch" result="noise" />
          <feColorMatrix in="noise" type="luminanceToAlpha" result="alphaNoise" />
          <feComponentTransfer in="alphaNoise" result="grain">
            <feFuncA type="discrete" tableValues={`${"1 ".repeat(51)}${"0 ".repeat(49)}`.trim()} />
          </feComponentTransfer>
          <feComposite operator="in" in="grain" in2="blur" result="grainClipped" />
          <feFlood floodColor="#ffffff" floodOpacity="0.25" result="white" />
          <feComposite operator="in" in="white" in2="grainClipped" result="speckle" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="speckle" />
          </feMerge>
        </filter>
      </defs>
      <ellipse cx="433" cy="446.5" rx="283" ry="296.5" fill="#008bff" filter={`url(#${filterId})`} />
    </svg>
  );
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

/** One odometer wheel: a 0–9 strip that springs to the target digit. */
function DigitWheel({ digit, delay, armed }: { digit: number; delay: number; armed: boolean }) {
  const target = armed ? digit : 0;
  return (
    <span className="op-roll__win">
      <motion.span
        className="op-roll__col"
        initial={false}
        animate={{ y: `${-target}em` }}
        transition={{ type: "spring", visualDuration: 0.75, bounce: 0.16, delay }}
      >
        {DIGITS.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </motion.span>
    </span>
  );
}

function OdometerValue({
  value,
  suffix,
  unit,
  mode,
  armed,
}: {
  value: number;
  suffix?: string;
  unit: string;
  mode: ViewMode;
  armed: boolean;
}) {
  const digits = String(Math.max(0, Math.round(value))).split("").map(Number);
  return (
    <p className="op-plan__price">
      <span
        className="op-plan__amount"
        role="text"
        aria-label={`${value}${suffix ?? ""} ${unit}`}
      >
        <span className="op-roll" aria-hidden="true">
          {digits.map((d, i) => (
            <DigitWheel key={digits.length - i} digit={d} delay={i * 0.06} armed={armed} />
          ))}
        </span>
        {suffix && (
          <span className="op-plan__currency" aria-hidden="true">
            {suffix}
          </span>
        )}
      </span>
      <span className="op-plan__per" aria-hidden="true">
        <AnimatePresence initial={false}>
          {mode === "expanded" && (
            <motion.span
              className="op-plan__note"
              initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.5, ease: EASE_OUT, delay: 0.12 } }}
              exit={{ opacity: 0, y: 6, filter: "blur(4px)", transition: { duration: 0.25, ease: "easeIn" } }}
            >
              mục tiêu 2026
            </motion.span>
          )}
        </AnimatePresence>
        <span>/ {unit}</span>
      </span>
    </p>
  );
}

/**
 * Short, faint light trail + soft spotlight that follows the cursor across the popular card.
 * Precise pointers only (mouse / trackpad); never mounts on touch devices.
 */
function CursorTrail({ host }: { host: RefObject<HTMLElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = host.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const LIFE = 240;
    const pts: { x: number; y: number; t: number }[] = [];
    const spot = { x: 0, y: 0, a: 0, target: 0 };
    let dpr = 1, w = 0, h = 0, raf = 0, last = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = el.clientWidth;
      h = el.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const frame = (now: number) => {
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      while (pts.length && now - pts[0].t > LIFE) pts.shift();
      spot.a += (spot.target - spot.a) * Math.min(1, dt / 140);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      if (spot.a > 0.002) {
        const g = ctx.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, 150);
        g.addColorStop(0, `rgba(255,255,255,${0.14 * spot.a})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }

      if (pts.length > 1) {
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.shadowColor = "rgba(255,255,255,0.6)";
        ctx.shadowBlur = 8;
        for (let i = 1; i < pts.length; i++) {
          const life = 1 - (now - pts[i].t) / LIFE;
          const k = life * life;
          ctx.strokeStyle = `rgba(255,255,255,${0.28 * k})`;
          ctx.lineWidth = 1 + 3 * k;
          ctx.beginPath();
          ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
          ctx.lineTo(pts[i].x, pts[i].y);
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
      }

      if (pts.length || Math.abs(spot.target - spot.a) > 0.002 || spot.a > 0.002) {
        raf = requestAnimationFrame(frame);
      } else {
        raf = 0;
        last = 0;
      }
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      pts.push({ x, y, t: performance.now() });
      spot.x = x;
      spot.y = y;
      spot.target = 1;
      wake();
    };
    const onLeave = () => {
      spot.target = 0;
      wake();
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [host]);

  return <canvas ref={canvasRef} className="op-plan__trail" aria-hidden="true" />;
}

function useFinePointer() {
  const [fine, setFine] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setFine(mq.matches && !reduce.matches);
    update();
    mq.addEventListener("change", update);
    reduce.addEventListener("change", update);
    return () => {
      mq.removeEventListener("change", update);
      reduce.removeEventListener("change", update);
    };
  }, []);
  return fine;
}

function StatCard({
  item,
  meta,
  mode,
  delay,
  active,
  armed,
  filterId,
}: {
  item: OdometerStatItem;
  meta: StatCardMeta;
  mode: ViewMode;
  delay: number;
  active: boolean;
  armed: boolean;
  filterId: string;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const finePointer = useFinePointer();
  const displayValue =
    mode === "current" ? item.value : Math.round(item.value * meta.growthFactor);

  return (
    <motion.article
      ref={cardRef}
      className={`op-plan${meta.popular ? " op-plan--popular" : ""}${active ? " is-active" : ""}`}
      variants={cardIn}
      initial="hidden"
      animate={armed ? "show" : "hidden"}
      custom={delay}
    >
      {meta.popular && <GrowthGlow filterId={filterId} />}
      {meta.popular && finePointer && <CursorTrail host={cardRef} />}

      <div className="op-plan__body">
        <div className="op-plan__head">
          <h3 className="op-plan__name">{item.label}</h3>
          <span className="op-plan__badge">{meta.badge}</span>
        </div>

        <OdometerValue
          value={displayValue}
          suffix={item.suffix}
          unit={meta.unit}
          mode={mode}
          armed={armed}
        />

        <Link to={meta.to} className="op-plan__cta">
          {meta.cta}
        </Link>

        <ul className="op-plan__features">
          {meta.highlights.map((f, i) => (
            <motion.li
              key={f}
              variants={featureIn}
              initial="hidden"
              animate={armed ? "show" : "hidden"}
              custom={delay + 0.25 + i * 0.06}
            >
              <Tick />
              <span>{f}</span>
            </motion.li>
          ))}
        </ul>
      </div>
    </motion.article>
  );
}

function ModeToggle({
  value,
  onChange,
  uid,
}: {
  value: ViewMode;
  onChange: (m: ViewMode) => void;
  uid: string;
}) {
  const options: { id: ViewMode; label: string }[] = [
    { id: "current", label: "Hiện tại" },
    { id: "expanded", label: "Lộ trình 2026" },
  ];
  return (
    <motion.div
      className="op-billing"
      role="radiogroup"
      aria-label="Chế độ xem chỉ số"
      variants={rise}
      initial="hidden"
      animate="show"
      custom={0.2}
    >
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            className={`op-billing__opt${on ? " is-on" : ""}`}
            onClick={() => onChange(o.id)}
          >
            {on && (
              <motion.span
                layoutId={`op-billing-pill-${uid}`}
                className="op-billing__pill"
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              />
            )}
            <span className="op-billing__label">{o.label}</span>
          </button>
        );
      })}
    </motion.div>
  );
}

/* ---------- mobile carousel ---------- */

function useCarousel(trackRef: RefObject<HTMLDivElement | null>, defaultIndex: number) {
  const [active, setActive] = useState(defaultIndex);
  const activeRef = useRef(active);
  activeRef.current = active;

  const cards = () => Array.from(trackRef.current?.querySelectorAll<HTMLElement>(".op-plan") ?? []);
  const isCarousel = () => {
    const t = trackRef.current;
    return !!t && t.scrollWidth > t.clientWidth + 1;
  };
  const leftFor = (el: HTMLElement) => {
    const t = trackRef.current!;
    return el.offsetLeft - (t.clientWidth - el.offsetWidth) / 2;
  };

  useLayoutEffect(() => {
    const t = trackRef.current;
    const el = cards()[defaultIndex];
    if (t && el && isCarousel()) t.scrollLeft = leftFor(el);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = trackRef.current;
    if (!t) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const mid = t.scrollLeft + t.clientWidth / 2;
        let best = 0, dist = Infinity;
        cards().forEach((c, i) => {
          const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
          if (d < dist) {
            dist = d;
            best = i;
          }
        });
        setActive(best);
      });
    };
    const ro = new ResizeObserver(() => {
      const el = cards()[activeRef.current];
      if (el && isCarousel()) t.scrollLeft = leftFor(el);
    });
    t.addEventListener("scroll", onScroll, { passive: true });
    ro.observe(t);
    return () => {
      cancelAnimationFrame(raf);
      t.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goTo = useCallback((i: number) => {
    const t = trackRef.current;
    const el = cards()[i];
    if (t && el) t.scrollTo({ left: leftFor(el), behavior: "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { active, goTo };
}

const CARD_DELAYS = [0.16, 0.06, 0.24, 0.32];

export function OdometerStats({
  items,
  title = "Số liệu học tập thực tế",
  subtitle = "Chuyển chế độ để xem bộ đếm số cuộn từng chữ số",
}: OdometerStatsProps) {
  const uid = useId().replace(/:/g, "");
  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const inView = useInView(rootRef, { once: true, margin: "-40px" });
  const [armed, setArmed] = useState(false);
  const [mode, setMode] = useState<ViewMode>("current");

  const popularIdx = Math.min(1, Math.max(0, items.length - 1));
  const { active, goTo } = useCarousel(trackRef, popularIdx);

  useEffect(() => {
    if (inView) setArmed(true);
  }, [inView]);

  return (
    <div ref={rootRef} className="op-pricing-page">
      <section className="op-pricing" aria-label={title}>
        <div className="op-pricing__head">
          <div className="op-pricing__title-wrap">
            <h2 className="op-pricing__title">
              {title.split(" ").slice(0, -1).map((w, i) => (
                <motion.span
                  key={`${w}-${i}`}
                  className="op-pricing__word"
                  variants={rise}
                  initial="hidden"
                  animate={armed ? "show" : "hidden"}
                  custom={0.04 + i * 0.05}
                >
                  {w}
                </motion.span>
              ))}
              <motion.span
                className="op-pricing__word op-pricing__word--accent"
                variants={rise}
                initial="hidden"
                animate={armed ? "show" : "hidden"}
                custom={0.18}
              >
                {title.split(" ").slice(-1)[0]}
              </motion.span>
            </h2>
            {subtitle && <p className="op-pricing__sub">{subtitle}</p>}
          </div>

          <ModeToggle value={mode} onChange={setMode} uid={uid} />
        </div>

        <div className="op-pricing__track" ref={trackRef}>
          {items.map((item, i) => {
            const meta = CARD_META_PRESETS[i % CARD_META_PRESETS.length];
            return (
              <StatCard
                key={item.label}
                item={item}
                meta={meta}
                mode={mode}
                delay={CARD_DELAYS[i % CARD_DELAYS.length]}
                active={i === active}
                armed={armed}
                filterId={`op-growth-glow-${uid}`}
              />
            );
          })}
        </div>

        <motion.div
          className="op-pricing__dots"
          role="tablist"
          aria-label="Chọn chỉ số"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.5 }}
        >
          {items.map((item, i) => (
            <button
              key={item.label}
              type="button"
              role="tab"
              aria-selected={i === active}
              aria-label={`Xem ${item.label}`}
              className={`op-pricing__dot${i === active ? " is-on" : ""}`}
              onClick={() => goTo(i)}
            />
          ))}
        </motion.div>
      </section>
    </div>
  );
}

export default OdometerStats;
