import { useEffect, useId, useRef, useState } from "react";
import { getTheme, setTheme } from "../../lib/storage";
import type { ThemeMode } from "../../types";
import "./theme-switch.css";

/**
 * Ported from PinUI `registry/theme-switch/` (MIT):
 * Preserves the exact Moon/Sun SVG morph, damped harmonic spring press,
 * falling droplet kinematics (squash + expanding ripple rings), and full
 * Droplet / Rain / Diwali stage when `compact={false}`.
 * Always synced with `getTheme()` / `setTheme()` and `ts:theme-change`.
 */
export type ThemeSwitchEffect = "droplet" | "rain" | "diwali";

export interface ThemeSwitchProps {
  compact?: boolean;
  onChange?: (mode: ThemeMode) => void;
  className?: string;
  defaultEffect?: ThemeSwitchEffect;
  onEffectChange?: (effect: ThemeSwitchEffect) => void;
  sound?: boolean;
  fill?: boolean;
}

const EFFECTS: { value: ThemeSwitchEffect; label: string }[] = [
  { value: "droplet", label: "Giọt nước" },
  { value: "rain", label: "Mưa rơi" },
  { value: "diwali", label: "Pháo hoa" },
];

const EASE_OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const SPRING_MS = 520;

function springLinear(durationS: number, bounce: number): string {
  const zeta = 1 - bounce;
  const omega = (2 * Math.PI) / durationS;
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  const pts: string[] = [];
  for (let i = 0, n = 48; i <= n; i++) {
    const t = (durationS * i) / n;
    const x = 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
    pts.push(i === n ? "1" : x.toFixed(4));
  }
  return `linear(${pts.join(", ")})`;
}

let compactDropSeq = 0;

function triggerCompactDroplet(button: HTMLButtonElement, next: ThemeMode) {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const supportsLinear = typeof CSS !== "undefined" && CSS.supports("transition-timing-function", "linear(0, 1)");
  const springEase = supportsLinear ? springLinear(SPRING_MS / 1000, 0.3) : EASE_OUT;

  // Damped spring button dip on impact
  const down = button.animate([{ transform: "scale(1)" }, { transform: "scale(0.9)" }], {
    duration: 90,
    easing: EASE_OUT,
    fill: "forwards",
  });
  down.finished
    .then(() => {
      const up = button.animate([{ transform: "scale(0.9)" }, { transform: "scale(1)" }], {
        duration: SPRING_MS,
        easing: springEase,
        fill: "forwards",
      });
      down.cancel();
      return up.finished.then(() => up.cancel());
    })
    .catch(() => {});

  // Fixed overlay for the falling droplet + ripples centered on the button
  const rect = button.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  const fx = document.createElement("div");
  fx.className = "pts__fx pts__fx--compact";
  fx.setAttribute("aria-hidden", "true");
  document.body.appendChild(fx);

  const dropColor = next === "dark" ? "#0b101b" : "#ffffff";
  const ringColor = next === "dark" ? "rgba(232, 180, 84, 0.55)" : "rgba(184, 122, 20, 0.5)";

  const drop = document.createElement("div");
  drop.className = "pts__drop";
  drop.style.left = `${cx - 11}px`;
  drop.style.top = `${cy - 30}px`;
  const bodyPath = "M12 0.5C12 0.5 2 12.6 2 21a10 10 0 0 0 20 0C22 12.6 12 0.5 12 0.5Z";
  const shadeId = `pts-c-drop-${++compactDropSeq}`;
  drop.innerHTML =
    `<svg viewBox="0 0 24 32" aria-hidden="true">` +
    `<defs><linearGradient id="${shadeId}" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0.45" stop-color="#000" stop-opacity="0"/>` +
    `<stop offset="1" stop-color="#000" stop-opacity="0.25"/>` +
    `</linearGradient></defs>` +
    `<path d="${bodyPath}" fill="${dropColor}"/>` +
    `<path d="${bodyPath}" fill="url(#${shadeId})" opacity="0.45"/>` +
    `<ellipse cx="8.2" cy="20" rx="2" ry="3.6" transform="rotate(18 8.2 20)" fill="#fff" opacity="0.4"/>` +
    `</svg>`;
  fx.appendChild(drop);

  const startDist = Math.min(cy + 8, 96);
  const fall = drop.animate(
    [
      { transform: `translateY(${-startDist}px) scale(0.92, 1.18)`, opacity: 0.9 },
      { transform: "translateY(0px) scale(0.9, 1.2)", opacity: 1 },
    ],
    { duration: 180, easing: "cubic-bezier(0.55, 0, 1, 0.65)", fill: "forwards" },
  );

  fall.finished
    .then(() => {
      const sq = drop.animate(
        [
          { transform: "translateY(0) scale(0.9, 1.2)", opacity: 1 },
          { transform: "translateY(0) scale(1.55, 0.5)", opacity: 1, offset: 0.3 },
          { transform: "translateY(0) scale(2.4, 0.12)", opacity: 0 },
        ],
        { duration: 220, easing: EASE_OUT, fill: "forwards" },
      );

      const ripples: Promise<unknown>[] = [sq.finished.catch(() => {})];
      for (let i = 0; i < 2; i++) {
        const ring = document.createElement("div");
        ring.className = "pts__ripple";
        ring.style.left = `${cx}px`;
        ring.style.top = `${cy}px`;
        ring.style.color = ringColor;
        fx.appendChild(ring);
        const rAnim = ring.animate(
          [{ transform: "scale(0.8)", opacity: 0.9 }, { transform: `scale(${2.6 + i * 1.1})`, opacity: 0 }],
          { duration: 540, delay: i * 100, easing: EASE_OUT, fill: "both" },
        );
        ripples.push(rAnim.finished.catch(() => {}));
      }
      return Promise.all(ripples);
    })
    .finally(() => {
      fx.remove();
    });
}

function MoonSvg() {
  return (
    <svg className="pts__icon pts__icon--moon" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M20.985 12.486C20.8913 14.2221 20.2967 15.894 19.2731 17.2994C18.2495 18.7048 16.8407 19.7837 15.217 20.4055C13.5934 21.0274 11.8243 21.1656 10.1238 20.8035C8.42322 20.4414 6.86395 19.5945 5.63446 18.3652C4.40497 17.1358 3.55789 15.5766 3.19562 13.8761C2.83334 12.1756 2.97139 10.4065 3.59308 8.78282C4.21476 7.15909 5.29346 5.75019 6.69877 4.72644C8.10409 3.70268 9.77586 3.1079 11.512 3.014C11.917 2.992 12.129 3.474 11.914 3.817C11.1949 4.96755 10.887 6.32787 11.0405 7.67595C11.194 9.02403 11.7999 10.2803 12.7593 11.2397C13.7187 12.1991 14.975 12.805 16.323 12.9585C17.6711 13.112 19.0314 12.8041 20.182 12.085C20.526 11.87 21.007 12.081 20.985 12.486Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SunSvg() {
  return (
    <svg className="pts__icon pts__icon--sun" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2V4M12 20V22M4.93 4.93L6.34 6.34M17.66 17.66L19.07 19.07M2 12H4M20 12H22M6.34 17.66L4.93 19.07M19.07 4.93L17.66 6.34" />
      </g>
    </svg>
  );
}

export function ThemeSwitch({
  compact = true,
  onChange,
  className = "",
  defaultEffect = "droplet",
  onEffectChange,
  fill = false,
}: ThemeSwitchProps) {
  const [mode, setMode] = useState<ThemeMode>(() => getTheme());
  const [effect, setEffect] = useState<ThemeSwitchEffect>(defaultEffect);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const fxRef = useRef<HTMLDivElement>(null);
  const radioName = useId();

  useEffect(() => {
    const onSync = (e: Event) => {
      const next = (e as CustomEvent<{ mode: ThemeMode }>).detail?.mode;
      if (next === "dark" || next === "light") setMode(next);
    };
    window.addEventListener("ts:theme-change", onSync);
    return () => window.removeEventListener("ts:theme-change", onSync);
  }, []);

  const commitMode = (next: ThemeMode) => {
    setMode(next);
    setTheme(next);
    window.dispatchEvent(new CustomEvent("ts:theme-change", { detail: { mode: next } }));
    onChange?.(next);
  };

  const toggle = () => {
    const next: ThemeMode = mode === "dark" ? "light" : "dark";
    if (buttonRef.current) {
      if (compact) {
        triggerCompactDroplet(buttonRef.current, next);
      } else if (rootRef.current && fxRef.current) {
        const root = rootRef.current;
        const rect = root.getBoundingClientRect();
        const bRect = buttonRef.current.getBoundingClientRect();
        const cx = bRect.left - rect.left + bRect.width / 2;
        const cy = bRect.top - rect.top + bRect.height / 2;
        const R = Math.ceil(Math.hypot(Math.max(cx, rect.width - cx), Math.max(cy, rect.height - cy))) + 4;
        const flood = document.createElement("div");
        flood.className = "pts__flood";
        flood.style.background = next === "dark" ? "#141414" : "#ffffff";
        root.insertBefore(flood, root.firstChild);
        const anim = flood.animate(
          { clipPath: [`circle(0px at ${cx}px ${cy}px)`, `circle(${R}px at ${cx}px ${cy}px)`] },
          { duration: 680, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "forwards" },
        );
        anim.finished
          .then(() => {
            flood.remove();
          })
          .catch(() => flood.remove());
      }
    }
    commitMode(next);
  };

  const isDark = mode === "dark";
  const label = isDark ? "Chuyển sang giao diện Sáng" : "Chuyển sang giao diện Tối";

  if (compact) {
    return (
      <div className={`pts pts--compact ${className}`} data-theme={mode}>
        <button
          ref={buttonRef}
          type="button"
          onClick={toggle}
          aria-label={label}
          title={isDark ? "Giao diện Sáng" : "Giao diện Tối"}
          className="pts__toggle"
        >
          <MoonSvg />
          <SunSvg />
        </button>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className={`pts ${className}`}
      data-theme={mode}
      data-effect={effect}
      data-fill={fill || undefined}
    >
      <div className="pts__stage">
        <button
          ref={buttonRef}
          type="button"
          onClick={toggle}
          className="pts__toggle"
          aria-label={label}
        >
          <MoonSvg />
          <SunSvg />
        </button>

        <fieldset className="pts__effects" data-pts-target="">
          <legend className="pts__sr">Hiệu ứng chuyển giao diện</legend>
          <span className="pts__thumb" aria-hidden="true" />
          {EFFECTS.map((option) => (
            <label key={option.value} className="pts__option">
              <input
                type="radio"
                name={radioName}
                value={option.value}
                checked={effect === option.value}
                onChange={() => {
                  setEffect(option.value);
                  onEffectChange?.(option.value);
                }}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </fieldset>
      </div>

      <div ref={fxRef} className="pts__fx" aria-hidden="true" />
    </div>
  );
}

export default ThemeSwitch;
