import { useRef, useState, type KeyboardEvent, type PointerEvent, type WheelEvent } from "react";
import { motion } from "motion/react";

/**
 * Ported & adapted from PinUI `registry/thermal-dial/ThermalDial.tsx` (MIT):
 * 96-tick rotary spring SVG dial with drag-around-ring, wheel & arrow-key control.
 */
export interface ThermalDialProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

const TICK_COUNT = 96;
const A0 = -115;
const A1 = 115;
const GAP_HALF = (360 - (A1 - A0)) / 2;
const CX = 110;
const CY = 118;
const RADIUS = 82;

function roundToStep(val: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, val));
  const snapped = Math.round((clamped - min) / step) * step + min;
  const decimals = String(step).includes(".") ? String(step).split(".")[1].length : 0;
  return Number(Math.min(max, Math.max(min, snapped)).toFixed(decimals));
}

export function ThermalDial({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
}: ThermalDialProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragging, setDragging] = useState(false);

  const safeRange = Math.max(1e-6, max - min);
  const frac = Math.max(0, Math.min(1, (value - min) / safeRange));
  const angle = A0 + frac * (A1 - A0);

  const computeFromPointer = (e: PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 220 - CX;
    const y = ((e.clientY - rect.top) / rect.height) * 200 - CY;
    let deg = (Math.atan2(x, -y) * 180) / Math.PI;
    if (deg > A1) deg = deg < A1 + GAP_HALF ? A1 : A0;
    if (deg < A0) deg = deg > A0 - GAP_HALF ? A0 : A1;
    const nextRaw = min + ((deg - A0) / (A1 - A0)) * safeRange;
    onChange(roundToStep(nextRaw, min, max, step));
  };

  const onWheel = (e: WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const dir = e.deltaY < 0 ? 1 : -1;
    onChange(roundToStep(value + dir * step, min, max, step));
  };

  const onKeyDown = (e: KeyboardEvent<SVGSVGElement>) => {
    const mult = e.shiftKey ? 5 : 1;
    if (e.key === "ArrowUp" || e.key === "ArrowRight") {
      e.preventDefault();
      onChange(roundToStep(value + step * mult, min, max, step));
    } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
      e.preventDefault();
      onChange(roundToStep(value - step * mult, min, max, step));
    } else if (e.key === "Home") {
      e.preventDefault();
      onChange(min);
    } else if (e.key === "End") {
      e.preventDefault();
      onChange(max);
    }
  };

  const decimals = String(step).includes(".") ? String(step).split(".")[1].length : 0;
  const displayVal = value.toFixed(decimals);

  return (
    <div className="liquid-glass relative flex flex-col items-center rounded-3xl p-4 select-none">
      {/* Subtle bottom thermal glow scaled by fraction */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 bottom-2 h-16 rounded-full blur-2xl transition-opacity duration-300"
        style={{
          opacity: 0.18 + frac * 0.35,
          background: frac > 0.65 ? "var(--accent)" : "var(--signal)",
        }}
      />

      <svg
        ref={svgRef}
        viewBox="0 0 220 185"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${displayVal}${unit}`}
        onPointerDown={(e) => {
          setDragging(true);
          e.currentTarget.setPointerCapture(e.pointerId);
          computeFromPointer(e);
        }}
        onPointerMove={(e) => {
          if (dragging) computeFromPointer(e);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onWheel={onWheel}
        onKeyDown={onKeyDown}
        className="relative z-10 w-full max-w-[220px] cursor-grab active:cursor-grabbing focus-visible:outline-2"
      >
        {/* 96 radial ticks */}
        {Array.from({ length: TICK_COUNT }, (_, i) => {
          const tf = i / (TICK_COUNT - 1);
          const a = A0 + tf * (A1 - A0);
          const lit = tf <= frac + 0.004;
          const headBoost = lit && frac - tf < 0.08 ? 4 : 0;
          const tickLen = (lit ? 9 : 6) + headBoost;
          const edgeFade = 1 - Math.pow(Math.abs(a) / 122, 4);
          return (
            <line
              key={i}
              x1={CX}
              x2={CX}
              y1={CY - RADIUS}
              y2={CY - RADIUS - tickLen}
              stroke={lit ? "var(--accent)" : "var(--fg-dim)"}
              strokeOpacity={((lit ? 0.92 : 0.32) * edgeFade).toFixed(2)}
              strokeWidth={lit ? 1.5 : 1.1}
              strokeLinecap="round"
              transform={`rotate(${a.toFixed(2)} ${CX} ${CY})`}
            />
          );
        })}

        {/* Spring Needle */}
        <motion.g
          initial={false}
          animate={{ rotate: angle }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          style={{ transformOrigin: `${CX}px ${CY}px` }}
        >
          <rect
            x={CX - 1.5}
            y={CY - RADIUS - 12}
            width="3"
            height="42"
            rx="1.5"
            fill="var(--fg)"
          />
        </motion.g>

        {/* Center Readout */}
        <text
          x={CX}
          y={CY + 6}
          textAnchor="middle"
          className="fill-[var(--fg)] font-mono text-[26px] font-bold tabular-nums"
        >
          {displayVal}
          <tspan className="fill-[var(--accent)] text-[13px] font-semibold">
            {unit ? ` ${unit}` : ""}
          </tspan>
        </text>
        <text
          x={CX}
          y={CY + 28}
          textAnchor="middle"
          className="fill-[var(--fg-muted)] text-[10px] font-semibold uppercase tracking-wider"
        >
          {label}
        </text>
      </svg>

      <div className="relative z-10 mt-1 flex w-full items-center justify-between px-2 font-mono text-[10px] text-[var(--fg-dim)] tabular-nums">
        <span>
          {min}
          {unit}
        </span>
        <span>Kéo hoặc cuộn để chỉnh</span>
        <span>
          {max}
          {unit}
        </span>
      </div>
    </div>
  );
}

export default ThermalDial;
