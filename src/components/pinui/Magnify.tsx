import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { MagnifyingGlassPlus } from "@phosphor-icons/react";
import { motion, useMotionValue, useSpring } from "motion/react";

/**
 * Ported & adapted from PinUI `registry/magnify/Magnify.tsx` (MIT):
 * Interactive magnifying lens overlay inspecting an image, diagram, or physics formula.
 * Tracks pointer with spring damping; click toggles elevated zoom level.
 */
export interface MagnifyProps {
  src?: string;
  title: string;
  formula?: string;
  children?: ReactNode;
  zoom?: number;
}

export function Magnify({
  src,
  title,
  formula,
  children,
  zoom: baseZoom = 1.65,
}: MagnifyProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [boosted, setBoosted] = useState(false);

  const rawX = useMotionValue(120);
  const rawY = useMotionValue(80);
  const lensX = useSpring(rawX, { stiffness: 300, damping: 28 });
  const lensY = useSpring(rawY, { stiffness: 300, damping: 28 });
  const [coords, setCoords] = useState({ x: 50, y: 50 });

  const activeZoom = boosted ? baseZoom + 0.65 : baseZoom;

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = hostRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    rawX.set(x);
    rawY.set(y);
    setCoords({
      x: (x / Math.max(1, rect.width)) * 100,
      y: (y / Math.max(1, rect.height)) * 100,
    });
    setActive(true);
  };

  const renderSubject = (magnified: boolean) => (
    <div className="flex h-full w-full flex-col justify-between p-5">
      {src && (
        <img
          src={src}
          alt={title}
          className="mb-3 h-36 w-full rounded-xl object-cover"
          draggable={false}
        />
      )}
      <div>
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-[var(--accent)]">
          {magnified ? `Phóng đại ${activeZoom.toFixed(1)}x` : "Soi chi tiết"}
        </span>
        <h3 className="mt-1 text-base font-bold text-[var(--fg)]">{title}</h3>
        {formula && (
          <div className="mt-2 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-raised)] px-3.5 py-2.5 font-mono text-sm font-semibold text-[var(--signal)]">
            {formula}
          </div>
        )}
        {children && <div className="mt-2 text-xs text-[var(--fg-muted)]">{children}</div>}
      </div>
    </div>
  );

  return (
    <div
      ref={hostRef}
      role="button"
      tabIndex={0}
      aria-label={`Kính lúp soi công thức: ${title}. Di chuột để soi, bấm để đổi độ phóng đại.`}
      onPointerMove={onMove}
      onPointerEnter={onMove}
      onPointerLeave={() => setActive(false)}
      onClick={() => setBoosted((v) => !v)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setActive((v) => !v);
          setBoosted((v) => !v);
        }
      }}
      className="liquid-glass relative cursor-crosshair overflow-hidden rounded-3xl select-none"
    >
      <div className="relative z-0">{renderSubject(false)}</div>

      {/* Magnifying Glass Hint Pill */}
      <div className="pointer-events-none absolute right-3 bottom-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)] px-2.5 py-1 text-[10px] font-semibold text-[var(--fg-muted)] backdrop-blur-md">
        <MagnifyingGlassPlus size={13} className="text-[var(--accent)]" />
        <span>{boosted ? `${activeZoom.toFixed(1)}x` : "Soi công thức"}</span>
      </div>

      {/* Interactive Lens */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ opacity: active ? 1 : 0, scale: active ? 1 : 0.7 }}
        transition={{ type: "spring", stiffness: 320, damping: 24 }}
        style={{
          x: lensX,
          y: lensY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        className="pointer-events-none absolute top-0 left-0 z-20 h-32 w-32 overflow-hidden rounded-full border-2 border-[var(--accent)] bg-[var(--bg-elevated)] shadow-2xl"
      >
        <div
          className="h-full w-full"
          style={{
            transform: `scale(${activeZoom})`,
            transformOrigin: `${coords.x}% ${coords.y}%`,
          }}
        >
          {renderSubject(true)}
        </div>
        <div
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background:
              "radial-gradient(circle at 32% 28%, rgba(255,255,255,0.28), transparent 45%)",
          }}
        />
      </motion.div>
    </div>
  );
}

export default Magnify;
