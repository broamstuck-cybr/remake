import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import "./magnify.css";

/**
 * Ported from PinUI `registry/magnify/Magnify.tsx` (MIT):
 * Interactive magnifying glass with realistic metal rim, collar/ferrule/grip
 * handle, lifting drop shadow, velocity tilt, and a glass lens that carries
 * a real zoomed copy of the poster specimen directly underneath it.
 */
export interface MagnifyProps {
  src?: string;
  title: string;
  formula?: string;
  children?: ReactNode;
  zoom?: number;
  zoomMax?: number;
  lensRadius?: number;
  theme?: "light" | "dark";
  hint?: boolean;
}

const W = 500;
const H = 440;
const R0 = 56;
const RIM = 6;
const REST = { x: 356, y: 292 };
const HANDLE_ANGLE = 42;
const TINT = 0.36;

function getSiteTheme(): "light" | "dark" {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function SpecimenContent({
  src,
  title,
  formula,
  children,
  magnified,
  zoomVal,
}: {
  src?: string;
  title: string;
  formula?: string;
  children?: ReactNode;
  magnified: boolean;
  zoomVal: number;
}) {
  return (
    <div className="pmag__specimen">
      {src && <img src={src} alt={title} className="pmag__media" draggable={false} />}
      <div>
        <span className="pmag__kicker">
          {magnified ? `Phóng đại ${zoomVal.toFixed(1)}×` : "Soi công thức & chi tiết"}
        </span>
        <h3 className="pmag__title">{title}</h3>
        {formula && <div className="pmag__formula">{formula}</div>}
        {children && <div className="pmag__extra">{children}</div>}
      </div>
    </div>
  );
}

export function Magnify({
  src,
  title,
  formula,
  children,
  zoom: zoomRest = 1.75,
  zoomMax = 2.65,
  lensRadius = 56,
  theme,
  hint = true,
}: MagnifyProps) {
  const reduced = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const frameRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [active, setActive] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [siteTheme, setSiteTheme] = useState<"light" | "dark">(() => theme ?? getSiteTheme());

  const activeTheme = theme ?? siteTheme;
  const dark = activeTheme === "dark";

  useEffect(() => {
    if (theme) return;
    const sync = () => setSiteTheme(getSiteTheme());
    window.addEventListener("ts:theme-change", sync);
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      window.removeEventListener("ts:theme-change", sync);
      mo.disconnect();
    };
  }, [theme]);

  const tx = useMotionValue(REST.x);
  const ty = useMotionValue(REST.y);
  const spring = { stiffness: 260, damping: 28, mass: 0.9 };
  const x = useSpring(tx, spring);
  const y = useSpring(ty, spring);

  const k = lensRadius / R0;
  const zoomSpring = useSpring(zoomRest, { stiffness: 200, damping: 22 });
  const innerZoom = useTransform(() => zoomSpring.get() / k);
  const innerX = useTransform(() => R0 - x.get() * innerZoom.get());
  const innerY = useTransform(() => R0 - y.get() * innerZoom.get());
  const tilt = useTransform(() => (reduced ? 0 : Math.max(-8, Math.min(8, x.getVelocity() / 140))));

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      if (e.contentRect.width > 0) setScale(e.contentRect.width / W);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    zoomSpring.set(zoomed ? zoomMax : zoomRest);
  }, [zoomed, zoomRest, zoomMax, zoomSpring]);

  const clamp = (v: number, max: number) => Math.max(0, Math.min(max, v));

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!frameRef.current) return;
    const r = frameRef.current.getBoundingClientRect();
    setActive(true);
    tx.set(clamp((e.clientX - r.left) / scale, W));
    ty.set(clamp((e.clientY - r.top) / scale, H));
  };

  const rest = () => {
    setActive(false);
    setZoomed(false);
    tx.set(REST.x);
    ty.set(REST.y);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 30 : 12;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const m = moves[e.key];
    if (m) {
      e.preventDefault();
      setActive(true);
      tx.set(clamp(tx.get() + m[0], W));
      ty.set(clamp(ty.get() + m[1], H));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setZoomed((z) => !z);
    } else if (e.key === "Escape") {
      rest();
    }
  };

  const lensOuter = (R0 + RIM) * 2;
  const currentZoom = zoomed ? zoomMax : zoomRest;

  return (
    <div className="pmag" data-theme={activeTheme}>
      <div
        ref={frameRef}
        role="button"
        aria-label={`Kính lúp soi công thức: ${title}. Di chuột hoặc dùng phím mũi tên để soi; bấm để phóng đại.`}
        tabIndex={0}
        className="pmag__frame"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={rest}
        onClick={() => setZoomed((z) => !z)}
        onKeyDown={onKey}
      >
        <div className="pmag__canvas" style={{ transform: `scale(${scale})` }}>
          {/* Paper + fractal grain + sheen */}
          <div className="pmag__paper pmag__fade">
            <svg className="pmag__grain" aria-hidden="true">
              <filter id={`${uid}-grain`}>
                <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
                <feColorMatrix
                  values={
                    dark
                      ? "0 0 0 0 0.9  0 0 0 0 0.88  0 0 0 0 0.82  0 0 0 0.9 0"
                      : "0 0 0 0 0.35  0 0 0 0 0.32  0 0 0 0 0.25  0 0 0 0.9 0"
                  }
                />
              </filter>
              <rect width="100%" height="100%" filter={`url(#${uid}-grain)`} />
            </svg>
            <div className="pmag__sheen" />
          </div>

          <SpecimenContent
            src={src}
            title={title}
            formula={formula}
            magnified={false}
            zoomVal={currentZoom}
          >
            {children}
          </SpecimenContent>

          {/* Physical Magnifying Glass */}
          <motion.div className="pmag__lens" style={{ x, y }}>
            <motion.div style={{ scale: k }}>
              <motion.div
                style={{ rotate: tilt }}
                animate={
                  active
                    ? { scale: 1.04 }
                    : !reduced
                      ? { scale: [1, 1.015, 1], transition: { duration: 3.2, repeat: Infinity, ease: "easeInOut" } }
                      : { scale: 1 }
                }
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
              >
                {/* Drop shadow on paper, lifts while held */}
                <motion.div
                  className="pmag__abs"
                  animate={{
                    x: active ? 16 : 9,
                    y: active ? 20 : 12,
                    opacity: (active ? 0.22 : 0.32) * (dark ? 1.6 : 1),
                    filter: active ? "blur(9px)" : "blur(5px)",
                  }}
                  transition={{ type: "spring", stiffness: 200, damping: 22 }}
                >
                  <div
                    className="pmag__abs pmag__shadow"
                    style={{
                      width: lensOuter,
                      height: lensOuter,
                      left: -lensOuter / 2,
                      top: -lensOuter / 2,
                      borderRadius: "50%",
                    }}
                  />
                  <div className="pmag__abs" style={{ transform: `rotate(${HANDLE_ANGLE}deg)`, transformOrigin: "0 0" }}>
                    <div
                      className="pmag__abs pmag__shadow"
                      style={{ width: 125, height: 15, left: R0 + RIM - 4, top: -7.5, borderRadius: 999 }}
                    />
                  </div>
                </motion.div>

                {/* Handle: steel collar, ferrule, black grip */}
                <div className="pmag__abs" style={{ transform: `rotate(${HANDLE_ANGLE}deg)`, transformOrigin: "0 0" }}>
                  <div className="pmag__abs pmag__collar" style={{ left: R0 + RIM - 3, top: -5, width: 30, height: 10 }} />
                  <div className="pmag__abs pmag__ferrule" style={{ left: R0 + RIM + 22, top: -7, width: 10, height: 14 }} />
                  <div className="pmag__abs pmag__grip" style={{ left: R0 + RIM + 31, top: -8, width: 92, height: 16 }} />
                </div>

                {/* Conic metallic rim */}
                <div
                  className="pmag__abs pmag__rim"
                  style={{ width: lensOuter, height: lensOuter, left: -lensOuter / 2, top: -lensOuter / 2 }}
                />

                {/* Glass lens carrying zoomed copy */}
                <div className="pmag__abs pmag__glass" style={{ width: R0 * 2, height: R0 * 2, left: -R0, top: -R0 }}>
                  <motion.div
                    className="pmag__abs"
                    style={{ x: innerX, y: innerY, scale: innerZoom, originX: 0, originY: 0, width: W, height: H }}
                  >
                    <div className="pmag__paper pmag__fade" />
                    <SpecimenContent
                      src={src}
                      title={title}
                      formula={formula}
                      magnified={true}
                      zoomVal={currentZoom}
                    >
                      {children}
                    </SpecimenContent>
                  </motion.div>
                  <div
                    className="pmag__abs pmag__tint"
                    style={{
                      background: `radial-gradient(circle at 34% 28%, rgba(255,255,255,.55), rgba(255,255,255,0) 26%), radial-gradient(circle at 50% 50%, rgba(190,214,190,${TINT * 0.26}) 55%, rgba(120,150,120,${TINT}) 100%)`,
                      boxShadow: `inset 0 0 10px 2px rgba(50,70,50,${TINT * 1.2}), inset 0 0 2px rgba(0,0,0,.6)`,
                    }}
                  />
                  <div className="pmag__abs pmag__glint" />
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {hint && (
        <p className="pmag__hint">
          Di chuột để soi · Bấm để phóng đại ({currentZoom.toFixed(1)}×)
        </p>
      )}
    </div>
  );
}

export default Magnify;
