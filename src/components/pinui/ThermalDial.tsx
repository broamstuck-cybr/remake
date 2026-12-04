import type React from "react";
import { useEffect, useId, useRef, useState } from "react";
import { animate, mix, motionValue, stagger, transform } from "motion/react";
import "./thermal-dial.css";

/**
 * Ported from PinUI `registry/thermal-dial/ThermalDial.tsx` (MIT):
 * 96-tick rotary spring SVG dial with travelling comet wave, hand-rolled
 * harmonic spring needle, rolling digit slots, staggered blurred header,
 * and living thermal wash from cold blue through amber to summer red.
 */
export interface ThermalDialProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  size?: number;
  theme?: "light" | "dark";
  hint?: boolean;
}

const N = 96;
const A0 = -115;
const A1 = 115;
const GAP_HALF = (360 - (A1 - A0)) / 2;
const CX = 220;
const CY = 322;
const R = 166;
const NEEDLE_TOP = CY - R - 16;
const NEEDLE_LEN = 100;
const SVGNS = "http://www.w3.org/2000/svg";

/* Normalized heat palette: cold blue -> cyan -> amber -> orange -> summer red */
const stops = [0, 0.22, 0.45, 0.72, 1];
const c1 = transform(stops, ["#1d4ed8", "#0e7490", "#c2410c", "#e01e0b", "#b3071f"]);
const c2 = transform(stops, ["#3b82f6", "#22d3ee", "#f59e0b", "#ff6410", "#ff3d1a"]);
const c3 = transform(stops, ["#bfdbfe", "#a5f3fc", "#fde68a", "#ffc24a", "#ffb347"]);

function roundToStep(val: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, val));
  const snapped = Math.round((clamped - min) / step) * step + min;
  const decimals = String(step).includes(".") ? String(step).split(".")[1].length : 0;
  return Number(Math.min(max, Math.max(min, snapped)).toFixed(decimals));
}

function getSiteTheme(): "light" | "dark" {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

export function ThermalDial({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
  size = 272,
  theme,
  hint = true,
}: ThermalDialProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const needleGradId = `pdial-needle-${uid}`;

  const [siteTheme, setSiteTheme] = useState<"light" | "dark">(() => theme ?? getSiteTheme());
  const activeTheme = theme ?? siteTheme;

  const rootRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const ticksRef = useRef<SVGGElement>(null);
  const needleRef = useRef<SVGGElement>(null);
  const washRef = useRef<HTMLDivElement>(null);
  const bloomRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLHeadingElement>(null);
  const numRef = useRef<HTMLDivElement>(null);
  const leadRef = useRef<HTMLSpanElement>(null);
  const mainRef = useRef<HTMLSpanElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);

  const decimals = String(step).includes(".") ? String(step).split(".")[1].length : 0;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const stepRef = useRef(step);
  stepRef.current = step;
  const decimalsRef = useRef(decimals);
  decimalsRef.current = decimals;
  const labelTextRef = useRef(label);
  labelTextRef.current = label;

  const externalSyncRef = useRef<((v: number) => void) | null>(null);
  const setLabelFnRef = useRef<((word: string) => void) | null>(null);

  const glowK = useRef(activeTheme === "light" ? 0.5 : 1);
  useEffect(() => {
    glowK.current = activeTheme === "light" ? 0.5 : 1;
  }, [activeTheme]);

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

  useEffect(() => {
    const root = rootRef.current!;
    const card = cardRef.current!;
    const dial = svgRef.current!;
    const ticksG = ticksRef.current!;
    const needle = needleRef.current!;
    const wash = washRef.current!;
    const bloom = bloomRef.current!;
    const halo = haloRef.current!;
    const labelEl = labelRef.current!;
    const numEl = numRef.current!;
    const leadDigit = leadRef.current!;
    const mainDigit = mainRef.current!;
    const hintEl = hintRef.current;

    const MIN = min;
    const MAX = max;
    const SAFE_RANGE = Math.max(1e-6, MAX - MIN);
    const START = Math.min(MAX, Math.max(MIN, value));
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let alive = true;
    const cleanups: (() => void)[] = [];

    const clamp = (v: number, a = MIN, b = MAX) => Math.min(b, Math.max(a, v));
    const toAngle = (v: number) => A0 + ((v - MIN) / SAFE_RANGE) * (A1 - A0);

    /* ── tick ring ── */
    ticksG.replaceChildren();
    const ticks: { el: SVGLineElement; tf: number; edge: number; len: number; op: string }[] = [];
    for (let i = 0; i < N; i++) {
      const tf = i / (N - 1);
      const a = A0 + tf * (A1 - A0);
      const line = document.createElementNS(SVGNS, "line");
      line.setAttribute("x1", String(CX));
      line.setAttribute("x2", String(CX));
      line.setAttribute("y1", String(CY - R));
      line.setAttribute("stroke-width", "1.2");
      line.setAttribute("transform", `rotate(${a.toFixed(2)} ${CX} ${CY})`);
      ticksG.appendChild(line);
      const edge = 1 - Math.pow(Math.abs(a) / 120, 4);
      ticks.push({ el: line, tf, edge, len: -1, op: "" });
    }

    /* ── rolling digit slots ── */
    let shownStr: string | null = null;
    function roll(el: HTMLElement, ch: string, dir: number) {
      if (el.textContent === ch) return;
      el.textContent = ch;
      if (reduce || !dir) return;
      animate(el, { y: [dir * 20, 0] }, { type: "spring", stiffness: 600, damping: 34 });
      animate(el, { opacity: [0.35, 1], filter: ["blur(5px)", "blur(0px)"] }, { duration: 0.24, ease: "easeOut" });
    }
    function setDigits(n: number, dir: number) {
      const dec = decimalsRef.current;
      const formatted = n.toFixed(dec);
      const lead = formatted.slice(0, -1);
      const tail = formatted.slice(-1);
      numEl.dataset.len = String(formatted.length);
      roll(leadDigit, lead, dir);
      roll(mainDigit, tail, dir);
    }

    /* ── header label: characters stagger in through a blur ── */
    let currentLabel: string | null = null;
    let labelTimer: ReturnType<typeof setTimeout> | undefined;
    const OUT_MS = 140;
    function buildWordSpans(word: string) {
      labelEl.replaceChildren(
        ...[...word].map((ch) =>
          Object.assign(document.createElement("span"), { textContent: ch === " " ? "\u00A0" : ch }),
        ),
      );
      return labelEl.querySelectorAll("span");
    }
    function lettersIn(word: string) {
      const fresh = buildWordSpans(word);
      if (reduce) return;
      animate(fresh, { y: [12, 0], scale: [0.92, 1] }, { type: "spring", stiffness: 420, damping: 26, delay: stagger(0.02) });
      animate(fresh, { opacity: [0, 1], filter: ["blur(6px)", "blur(0px)"] }, { duration: 0.3, delay: stagger(0.02), ease: "easeOut" });
    }
    function setLabelText(nextWord: string) {
      if (nextWord === currentLabel) return;
      const first = currentLabel === null;
      currentLabel = nextWord;
      clearTimeout(labelTimer);
      if (first || reduce) return lettersIn(nextWord);
      const old = labelEl.querySelectorAll("span");
      animate(old, { y: -8, opacity: 0, filter: "blur(5px)" }, { duration: OUT_MS / 1000, delay: stagger(0.01), ease: "easeIn" });
      labelTimer = setTimeout(() => {
        if (alive && currentLabel === nextWord) lettersIn(nextWord);
      }, OUT_MS + old.length * 10);
    }
    setLabelFnRef.current = setLabelText;
    cleanups.push(() => clearTimeout(labelTimer));

    /* ── hand-rolled harmonic spring + wave clock ── */
    let target = reduce ? START : MIN;
    let cur = target;
    let vel = 0;
    let wave = 0;
    let lastColorAt: number | null = null;
    let prevNumeric = START;
    const glowIn = motionValue(reduce ? 1 : 0);

    function render() {
      const f = clamp((cur - MIN) / SAFE_RANGE, 0, 1);

      if (lastColorAt === null || Math.abs(f - lastColorAt) > 0.002) {
        root.style.setProperty("--pdial-c1", c1(f));
        root.style.setProperty("--pdial-c2", c2(f));
        root.style.setProperty("--pdial-c3", c3(f));
        lastColorAt = f;
      }

      const amp = reduce ? 0 : 0.8 + f * 1.6;
      for (let i = 0; i < N; i++) {
        const tk = ticks[i];
        const on = tk.tf <= f + 0.001;
        const behind = f - tk.tf;
        const comet = on && behind < 0.12 ? (1 - behind / 0.12) * 7 : 0;
        const undulate = on ? Math.sin(wave + i * 0.5) * amp : 0;
        const len = (on ? 12 : 9) + comet + undulate;
        const op = ((on ? 0.42 + (1 - clamp(behind * 2.2, 0, 1)) * 0.58 : 0.26) * tk.edge).toFixed(3);
        if (Math.abs(len - tk.len) > 0.04) {
          tk.el.setAttribute("y2", (CY - R - len).toFixed(2));
          tk.len = len;
        }
        if (op !== tk.op) {
          tk.el.setAttribute("stroke-opacity", op);
          tk.op = op;
        }
      }

      needle.setAttribute("transform", `rotate(${toAngle(cur).toFixed(2)} ${CX} ${CY})`);

      const breathe = reduce ? 1 : 1 + Math.sin(wave * 0.5) * 0.015;
      wash.style.transform = `scaleY(${(mix(0.62, 1.05, f) * breathe).toFixed(4)})`;
      const g = glowIn.get() * glowK.current;
      bloom.style.opacity = (g * mix(0.4, 0.95, f) * breathe).toFixed(3);
      halo.style.opacity = (g * mix(0.2, 0.6, f)).toFixed(3);

      const snapped = roundToStep(cur, MIN, MAX, stepRef.current);
      const nextStr = snapped.toFixed(decimalsRef.current);
      if (nextStr !== shownStr) {
        const dir = shownStr === null ? 0 : Math.sign(snapped - prevNumeric);
        prevNumeric = snapped;
        shownStr = nextStr;
        setDigits(snapped, dir);
        card.setAttribute("aria-valuenow", String(snapped));
        card.setAttribute("aria-valuetext", `${nextStr}${unit ? ` ${unit}` : ""}`);
      }
    }

    let raf = 0;
    let last = performance.now();
    function tick(now: number) {
      let frames = Math.min(60, (now - last) / 16.67);
      last = now;
      wave += frames * 0.055;
      if (reduce) {
        cur = target;
      } else {
        const k = 0.16;
        const d = 0.76;
        while (frames > 0) {
          const dt = Math.min(1, frames);
          frames -= dt;
          vel += (target - cur) * k * dt;
          vel *= Math.pow(d, dt);
          cur += vel * dt;
        }
        if (Math.abs(target - cur) < 0.005 * SAFE_RANGE && Math.abs(vel) < 0.005 * SAFE_RANGE) {
          cur = target;
          vel = 0;
        }
      }
      render();
      raf = requestAnimationFrame(tick);
    }
    cleanups.push(() => cancelAnimationFrame(raf));

    let reported = START;
    const setTarget = (v: number, emit = true) => {
      target = roundToStep(v, MIN, MAX, stepRef.current);
      if (emit && target !== reported) {
        reported = target;
        onChangeRef.current?.(target);
      }
    };
    externalSyncRef.current = (v: number) => {
      reported = roundToStep(v, MIN, MAX, stepRef.current);
      target = reported;
    };

    /* ── intro sweep ── */
    let introTimer: ReturnType<typeof setTimeout> | undefined;
    function intro() {
      if (!alive) return;
      setLabelText(labelTextRef.current);
      last = performance.now();
      raf = requestAnimationFrame(tick);
      if (reduce) {
        card.style.opacity = "1";
        if (hintEl) hintEl.style.opacity = "1";
        return;
      }
      animate(card, { scale: [0.9, 1], y: [24, 0] }, { type: "spring", stiffness: 150, damping: 18 });
      animate(card, { opacity: [0, 1], filter: ["blur(14px)", "blur(0px)"] }, { duration: 0.55, ease: "easeOut" });
      animate(ticks.map((t) => t.el), { opacity: [0, 1] }, { duration: 0.28, delay: stagger(0.005, { startDelay: 0.15, from: "center" }) });
      animate(needle, { opacity: [0, 1] }, { duration: 0.35, delay: 0.35 });
      animate(glowIn, 1, { duration: 1.2, delay: 0.25, ease: "easeOut" });
      if (hintEl) animate(hintEl, { opacity: [0, 1], y: [6, 0] }, { duration: 0.5, delay: 0.9, ease: "easeOut" });
      introTimer = setTimeout(() => {
        if (alive) target = START;
      }, 280);
    }
    cleanups.push(() => clearTimeout(introTimer));
    void Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 500))]).then(intro);

    /* ── drag round the ring ── */
    let dragging = false;
    function valueFromPointer(e: PointerEvent) {
      const b = dial.getBoundingClientRect();
      const x = ((e.clientX - b.left) / b.width) * 440 - CX;
      const y = ((e.clientY - b.top) / b.height) * 458 - CY;
      let a = (Math.atan2(x, -y) * 180) / Math.PI;
      if (a > A1) a = a < A1 + GAP_HALF ? A1 : A0;
      if (a < A0) a = a > A0 - GAP_HALF ? A0 : A1;
      return MIN + ((a - A0) / (A1 - A0)) * SAFE_RANGE;
    }
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      dragging = true;
      card.dataset.dragging = "true";
      card.setPointerCapture(e.pointerId);
      setTarget(valueFromPointer(e));
    };
    const onMove = (e: PointerEvent) => {
      if (dragging) setTarget(valueFromPointer(e));
    };
    const release = () => {
      if (!dragging) return;
      dragging = false;
      card.dataset.dragging = "false";
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setTarget(target + (e.deltaY < 0 ? 1 : -1) * stepRef.current);
    };
    const onKey = (e: KeyboardEvent) => {
      const mult = e.shiftKey ? 5 : 1;
      const s = stepRef.current * mult;
      const map: Record<string, number> = { ArrowUp: s, ArrowRight: s, ArrowDown: -s, ArrowLeft: -s };
      if (e.key in map) setTarget(target + map[e.key]);
      else if (e.key === "Home") setTarget(MIN);
      else if (e.key === "End") setTarget(MAX);
      else return;
      e.preventDefault();
    };
    card.addEventListener("pointerdown", onDown);
    card.addEventListener("pointermove", onMove);
    card.addEventListener("pointerup", release);
    card.addEventListener("pointercancel", release);
    card.addEventListener("wheel", onWheel, { passive: false });
    card.addEventListener("keydown", onKey);
    cleanups.push(() => {
      card.removeEventListener("pointerdown", onDown);
      card.removeEventListener("pointermove", onMove);
      card.removeEventListener("pointerup", release);
      card.removeEventListener("pointercancel", release);
      card.removeEventListener("wheel", onWheel);
      card.removeEventListener("keydown", onKey);
    });

    return () => {
      alive = false;
      externalSyncRef.current = null;
      setLabelFnRef.current = null;
      cleanups.forEach((fn) => fn());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [min, max]);

  useEffect(() => {
    externalSyncRef.current?.(value);
  }, [value]);

  useEffect(() => {
    setLabelFnRef.current?.(label);
  }, [label]);

  const isDegree = unit === "°" || unit === "°C";

  return (
    <div
      ref={rootRef}
      className="pdial"
      data-theme={activeTheme}
      style={{ "--pdial-w": `min(${size}px, 80vw)` } as React.CSSProperties}
    >
      <div className="pdial__wrap">
        <div ref={haloRef} className="pdial__halo" aria-hidden="true" />
        <div ref={bloomRef} className="pdial__bloom" aria-hidden="true" />

        <div
          ref={cardRef}
          className="pdial__card"
          tabIndex={0}
          role="slider"
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          aria-valuetext={`${value.toFixed(decimals)}${unit ? ` ${unit}` : ""}`}
        >
          <div className="pdial__clip">
            <div ref={washRef} className="pdial__wash" />
            <div className="pdial__walls" />
          </div>
          <div className="pdial__rim" />

          <svg ref={svgRef} className="pdial__dial" viewBox="0 0 440 458" aria-hidden="true">
            <defs>
              <linearGradient id={needleGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" style={{ stopColor: "var(--pdial-ink)" }} stopOpacity="1" />
                <stop offset="1" style={{ stopColor: "var(--pdial-ink)" }} stopOpacity=".12" />
              </linearGradient>
            </defs>
            <g ref={ticksRef} className="pdial__ticks" strokeLinecap="round" />
            <g ref={needleRef} className="pdial__needle">
              <rect
                x={CX - 0.9}
                y={NEEDLE_TOP}
                width="1.8"
                height={NEEDLE_LEN}
                rx=".9"
                fill={`url(#${needleGradId})`}
              />
            </g>
          </svg>

          <h3 ref={labelRef} className="pdial__season" aria-hidden="true" />

          <div className="pdial__value" aria-hidden="true">
            <div ref={numRef} className="pdial__num" data-len={String(value.toFixed(decimals).length)}>
              <span className="pdial__slot pdial__lead">
                <span ref={leadRef} />
              </span>
              <span className="pdial__slot pdial__main">
                <span ref={mainRef} />
                {isDegree && <i className="pdial__degree" />}
              </span>
            </div>
            {unit && !isDegree && <span className="pdial__unit">{unit}</span>}
            {unit === "°C" && <span className="pdial__unit">°C</span>}
          </div>
        </div>
      </div>

      {hint && (
        <p ref={hintRef} className="pdial__hint">
          Kéo quanh vòng hoặc cuộn để chỉnh
        </p>
      )}
    </div>
  );
}

export default ThermalDial;
