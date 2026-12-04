import type React from "react";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { animate } from "motion/react";
import "./chips.css";

/**
 * Ported from PinUI `registry/chips/Chips.tsx` (MIT):
 * Tactile 3D extruded filter chips with spring press depth (`--lift`),
 * ground shadow squash, hover micro-tilt, Web Audio plastic click feedback,
 * and active inversion.
 */
export interface ChipItem {
  id: string;
  label: string;
  count?: number;
}

export interface ChipsProps {
  items: ChipItem[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
  corner?: number;
  shadow?: number;
  theme?: "light" | "dark";
  sound?: boolean;
}

const SOFT = { type: "spring", stiffness: 420, damping: 30, mass: 0.7 } as const;
const SNAP = { type: "spring", stiffness: 900, damping: 26, mass: 0.5 } as const;
const POP = { type: "spring", stiffness: 700, damping: 18, mass: 0.6 } as const;

const DOWN = 1;

function useChipSound(enabled: boolean) {
  const engine = useRef<{ ctx: AudioContext; master: GainNode; noise: AudioBuffer } | null>(null);
  const on = useRef(enabled);
  on.current = enabled;
  const lastHover = useRef(0);

  const ensure = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!engine.current) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
      const len = Math.floor(ctx.sampleRate * 0.4);
      const noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      engine.current = { ctx, master, noise };
    }
    if (engine.current.ctx.state === "suspended") void engine.current.ctx.resume();
    return engine.current;
  }, []);

  useEffect(() => () => void engine.current?.ctx.close().catch(() => {}), []);

  const voice = useCallback(
    ({
      f = 200,
      f2 = 100,
      dur = 0.06,
      type = "triangle" as OscillatorType,
      g = 0.3,
      noise = 0.7,
      nf = 3000,
      q = 1.2,
      delay = 0,
    } = {}) => {
      if (!on.current) return;
      const e = ensure();
      if (!e) return;
      const { ctx, master } = e;
      const t0 = ctx.currentTime + delay;

      if (noise > 0) {
        const src = ctx.createBufferSource();
        src.buffer = e.noise;
        src.playbackRate.value = 0.8 + Math.random() * 0.5;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = nf;
        bp.Q.value = q;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, t0);
        ng.gain.exponentialRampToValueAtTime(Math.max(0.001, noise * g), t0 + 0.003);
        ng.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.8);
        src.connect(bp).connect(ng).connect(master);
        src.start(t0);
        src.stop(t0 + dur + 0.08);
      }

      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f, t0);
      o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t0 + dur);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.0001, t0);
      og.gain.exponentialRampToValueAtTime(Math.max(0.001, g), t0 + 0.004);
      og.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(og).connect(master);
      o.start(t0);
      o.stop(t0 + dur + 0.08);
    },
    [ensure],
  );

  return useRef({
    unlock: () => {
      if (on.current) ensure();
    },
    press: () => voice({ f: 240, f2: 110, dur: 0.05, g: 0.22, noise: 0.75, nf: 3100, q: 1.1 }),
    release: () => voice({ f: 330, f2: 220, dur: 0.032, g: 0.1, noise: 0.5, nf: 5400, q: 1.5 }),
    select: () => {
      voice({ f: 250, f2: 105, dur: 0.055, g: 0.24, noise: 0.75, nf: 2900, q: 1.1 });
      voice({ f: 560, f2: 300, dur: 0.12, g: 0.07, noise: 0.12, nf: 2200, type: "sine", delay: 0.014 });
    },
    hover: () => {
      const now = performance.now();
      if (now - lastHover.current < 110) return;
      lastHover.current = now;
      voice({ f: 1500, f2: 1250, dur: 0.014, g: 0.016, noise: 0.35, nf: 7200, q: 3 });
    },
  }).current;
}

export function Chips({
  items,
  value,
  onChange,
  ariaLabel = "Bộ lọc nhanh",
  corner = 14,
  shadow = 46,
  theme,
  sound = true,
}: ChipsProps) {
  const sfx = useChipSound(sound);
  const rootRef = useRef<HTMLDivElement>(null);
  const chipRefs = useRef(new Map<string, HTMLButtonElement>());
  const prevValueRef = useRef(value);

  const edge = useCallback(() => {
    const list = rootRef.current?.querySelector(".pchips__list");
    if (!list) return 4;
    return parseFloat(getComputedStyle(list).getPropertyValue("--pchips-edge")) || 4;
  }, []);

  const isOn = (el: HTMLElement) => el.dataset.selected === "true";

  const depth = useCallback(
    (el: HTMLElement, px: number, transition: object = SNAP) => {
      const full = edge();
      animate(el, { y: full - px }, transition);
      el.style.setProperty("--lift", `${px}px`);
      const ground = el.querySelector<HTMLElement>(".pchips__ground");
      if (ground) {
        animate(
          ground,
          { opacity: 0.25 + (px / full) * 0.75, scaleX: 0.84 + (px / full) * 0.16 },
          { duration: 0.18 },
        );
      }
    },
    [edge],
  );

  const settle = useCallback(() => {
    const full = edge();
    chipRefs.current.forEach((el) => {
      const on = isOn(el);
      animate(el, { y: on ? full - DOWN : 0, scale: 1, opacity: 1 }, { duration: 0 });
      el.style.setProperty("--lift", `${on ? DOWN : full}px`);
      const ground = el.querySelector<HTMLElement>(".pchips__ground");
      if (ground) animate(ground, { opacity: on ? 0.36 : 1, scaleX: on ? 0.86 : 1 }, { duration: 0 });
    });
  }, [edge]);

  useLayoutEffect(() => {
    const prev = prevValueRef.current;
    if (prev === value) {
      settle();
      return;
    }
    prevValueRef.current = value;
    chipRefs.current.forEach((el, chipId) => {
      const icon = el.querySelector<SVGElement>(".pchips__icon");
      el.dataset.selected = String(chipId === value);
      if (chipId === value) {
        depth(el, DOWN);
        animate(el, { scale: [0.97, 1.02, 1] }, { duration: 0.3, ease: [0.2, 0.8, 0.2, 1] });
        if (icon) animate(icon, { rotate: [-14, 0], scale: [1.22, 1] }, SNAP);
      } else if (chipId === prev) {
        depth(el, edge(), POP);
        animate(el, { scale: 1 }, SOFT);
        if (icon) animate(icon, { rotate: 0, scale: 1 }, SOFT);
      }
    });
  }, [value, items, depth, edge, settle]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    let last = edge();
    const observer = new ResizeObserver(() => {
      const next = edge();
      if (next !== last) {
        last = next;
        settle();
      }
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, [edge, settle]);

  function handleSelect(id: string) {
    if (id === value) {
      sfx.release();
      return;
    }
    sfx.select();
    onChange(id);
  }

  function wire(id: string) {
    const held = { current: false };
    const el = () => chipRefs.current.get(id);
    const icon = () => el()?.querySelector<SVGElement>(".pchips__icon") ?? null;
    const canHover = () => typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches;

    return {
      onPointerEnter: () => {
        const chip = el();
        if (!chip || !canHover() || held.current || isOn(chip)) return;
        sfx.hover();
        animate(chip, { y: -2, scale: 1.015 }, SOFT);
        const i = icon();
        if (i) animate(i, { rotate: -7, scale: 1.14 }, SOFT);
      },
      onPointerLeave: () => {
        const chip = el();
        if (!chip || !canHover() || held.current || isOn(chip)) return;
        animate(chip, { y: 0, scale: 1 }, SOFT);
        const i = icon();
        if (i) animate(i, { rotate: 0, scale: 1 }, SOFT);
      },
      onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
        if (event.button !== 0) return;
        const chip = el();
        if (!chip) return;
        sfx.unlock();
        held.current = true;
        try {
          chip.setPointerCapture(event.pointerId);
        } catch {
          /* capture optional */
        }
        sfx.press();
        depth(chip, DOWN);
        animate(chip, { scale: 0.975 }, SNAP);
        const i = icon();
        if (i) animate(i, { rotate: 0, scale: 0.94 }, SNAP);
      },
      release: () => {
        const chip = el();
        if (!chip || !held.current) return;
        held.current = false;
        if (isOn(chip)) return;
        sfx.release();
        depth(chip, edge(), POP);
        animate(chip, { scale: 1 }, SOFT);
        const i = icon();
        if (i) animate(i, { scale: 1 }, SOFT);
      },
    };
  }

  const handlers = useRef(new Map<string, ReturnType<typeof wire>>());
  const handlersFor = (id: string) => {
    let h = handlers.current.get(id);
    if (!h) {
      h = wire(id);
      handlers.current.set(id, h);
    }
    return h;
  };

  function onKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const step =
      event.key === "ArrowRight" || event.key === "ArrowDown"
        ? 1
        : event.key === "ArrowLeft" || event.key === "ArrowUp"
          ? -1
          : 0;
    if (!step) return;
    event.preventDefault();
    const next = items[(index + step + items.length) % items.length];
    if (next) chipRefs.current.get(next.id)?.focus();
  }

  const v = Math.min(100, Math.max(0, shadow)) / 100;
  const style = {
    "--corner": `${Math.min(40, Math.max(0, corner))}px`,
    "--shade": (v * 2).toFixed(3),
    "--cast": (0.04 + v * 0.52).toFixed(3),
  } as React.CSSProperties;

  return (
    <div ref={rootRef} className="pchips" data-theme={theme} style={style}>
      <div className="pchips__list" role="listbox" aria-label={ariaLabel}>
        <div className="pchips__row">
          {items.map((item, index) => {
            const h = handlersFor(item.id);
            const on = value === item.id;
            return (
              <button
                key={item.id}
                ref={(node) => {
                  if (node) chipRefs.current.set(item.id, node);
                  else chipRefs.current.delete(item.id);
                }}
                className="pchips__chip"
                type="button"
                role="option"
                aria-selected={on}
                data-selected={on}
                onPointerEnter={h.onPointerEnter}
                onPointerLeave={h.onPointerLeave}
                onPointerDown={h.onPointerDown}
                onPointerUp={h.release}
                onPointerCancel={h.release}
                onClick={() => handleSelect(item.id)}
                onKeyDown={(event) => onKeyDown(event, index)}
              >
                <span className="pchips__ground" aria-hidden="true" />
                <svg className="pchips__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="6.5" fill="currentColor" />
                </svg>
                <span className="pchips__label">{item.label}</span>
                {typeof item.count === "number" && (
                  <span className="pchips__count">{item.count}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default Chips;
