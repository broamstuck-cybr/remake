import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { Check, Copy, ShareNetwork } from "@phosphor-icons/react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";

/**
 * LucianLabs Motion & Editorial Kit (MIT License, adapted for TeenSchools)
 * Ports #205, #220, #223, #228, #237, #245, #251, #260, #281, #318, #335.
 */

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/* --------------------------------------------------------------------------
 * 1. StickyStackCards (#223) — Shrinking sticky card stack
 * -------------------------------------------------------------------------- */
export interface StickyStackItem {
  num: string;
  title: string;
  body: string;
  badge?: string;
}

export function StickyStackCards({ items }: { items: StickyStackItem[] }) {
  return (
    <div className="relative space-y-6 pb-8">
      {items.map((item, idx) => (
        <motion.article
          key={item.num}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.55, ease: EASE_OUT, delay: idx * 0.05 }}
          className="liquid-glass sticky rounded-3xl p-6 shadow-xl"
          style={{
            top: `${84 + idx * 14}px`,
            zIndex: idx + 1,
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-xs font-bold text-[var(--accent)] tabular-nums">
              {item.num}
            </span>
            {item.badge && (
              <span className="rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--signal)]">
                {item.badge}
              </span>
            )}
          </div>
          <h3 className="mt-4 text-xl font-bold text-[var(--fg)]">{item.title}</h3>
          <p className="mt-2 max-w-[54ch] text-sm leading-relaxed text-[var(--fg-muted)]">
            {item.body}
          </p>
        </motion.article>
      ))}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * 2. StaggerRevealGrid (#251) — Staggered viewport entrance grid
 * -------------------------------------------------------------------------- */
export function StaggerRevealGrid({
  children,
  className = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3",
}: {
  children: ReactNode[];
  className?: string;
}) {
  return (
    <div className={className}>
      {children.map((child, idx) => (
        <motion.div
          key={idx}
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.5, ease: EASE_OUT, delay: Math.min(idx * 0.06, 0.36) }}
        >
          {child}
        </motion.div>
      ))}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * 3. WordFillParagraph (#260) — Scroll-filled sentence (*word* blooms accent)
 * -------------------------------------------------------------------------- */
function FillWord({
  word,
  accent,
  index,
  total,
  progress,
}: {
  word: string;
  accent: boolean;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const start = (index / Math.max(1, total)) * 0.78;
  const end = Math.min(1, start + 0.22);
  const opacity = useTransform(progress, [start, end], [0.68, 1]);
  return (
    <motion.span
      style={{ opacity }}
      className={`inline-block ${accent ? "font-semibold text-[var(--accent)]" : "text-[var(--fg)]"}`}
    >
      {word}
    </motion.span>
  );
}

export function WordFillParagraph({
  text,
  kicker,
  className = "",
}: {
  text: string;
  kicker?: string;
  className?: string;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: hostRef,
    offset: ["start 0.85", "end 0.4"],
  });

  const tokens: { word: string; accent: boolean }[] = [];
  text.split("*").forEach((chunk, ci) => {
    chunk
      .trim()
      .split(/\s+/)
      .forEach((w) => {
        if (w) tokens.push({ word: w, accent: ci % 2 === 1 });
      });
  });

  return (
    <div ref={hostRef} className={`liquid-glass rounded-3xl p-6 md:p-8 ${className}`}>
      {kicker && (
        <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--fg-dim)]">
          {kicker}
        </p>
      )}
      <p className="flex flex-wrap gap-x-[0.3em] gap-y-1 text-lg leading-snug font-semibold md:text-2xl">
        {tokens.map((tok, i) => (
          <FillWord
            key={`${tok.word}-${i}`}
            word={tok.word}
            accent={tok.accent}
            index={i}
            total={tokens.length}
            progress={scrollYProgress}
          />
        ))}
      </p>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * 4. LineMaskReveal (#237) — Masked line-by-line upward slide reveal
 * -------------------------------------------------------------------------- */
export function LineMaskReveal({
  lines,
  className = "",
}: {
  lines: string[];
  className?: string;
}) {
  return (
    <div className={`space-y-1.5 leading-[1.24] ${className}`}>
      {lines.map((line, i) => (
        <motion.div
          key={i}
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.34, ease: EASE_OUT, delay: i * 0.06 }}
        >
          {line}
        </motion.div>
      ))}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * 5. GlowBorderCard (#228) — Pointer-following specular border glow
 * -------------------------------------------------------------------------- */
export function GlowBorderCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const [pos, setPos] = useState({ x: 50, y: 50, on: false });

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setPos({
      x: e.clientX - r.left,
      y: e.clientY - r.top,
      on: true,
    });
  };

  return (
    <div
      onPointerMove={onMove}
      onPointerLeave={() => setPos((p) => ({ ...p, on: false }))}
      className={`relative overflow-hidden rounded-3xl border border-[var(--border-glass)] bg-[var(--surface-glass)] p-[1.5px] ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: pos.on ? 1 : 0,
          background: `radial-gradient(240px circle at ${pos.x}px ${pos.y}px, var(--accent), transparent 68%)`,
        }}
      />
      <div className="relative z-10 h-full w-full rounded-[calc(1.5rem-2px)] bg-[var(--bg-elevated)] p-5">
        {children}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * 6. DirectionAwareTile (#335) — Enters/exits from pointer's nearest edge
 * -------------------------------------------------------------------------- */
type Edge = "top" | "right" | "bottom" | "left" | null;

const EDGE_OFFSET: Record<Exclude<Edge, null>, { x: string; y: string }> = {
  top: { x: "0%", y: "-100%" },
  right: { x: "100%", y: "0%" },
  bottom: { x: "0%", y: "100%" },
  left: { x: "-100%", y: "0%" },
};

function detectEdge(el: HTMLElement, cx: number, cy: number): Exclude<Edge, null> {
  const r = el.getBoundingClientRect();
  const dxTop = Math.abs(cy - r.top);
  const dxBottom = Math.abs(r.bottom - cy);
  const dxLeft = Math.abs(cx - r.left);
  const dxRight = Math.abs(r.right - cx);
  const min = Math.min(dxTop, dxBottom, dxLeft, dxRight);
  if (min === dxTop) return "top";
  if (min === dxBottom) return "bottom";
  if (min === dxLeft) return "left";
  return "right";
}

export function DirectionAwareTile({
  children,
  overlay,
  onClick,
  className = "",
}: {
  children: ReactNode;
  overlay: ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  const [hovered, setHovered] = useState(false);
  const [edge, setEdge] = useState<Exclude<Edge, null>>("bottom");

  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onClick();
        }
      }}
      onPointerEnter={(e) => {
        setEdge(detectEdge(e.currentTarget, e.clientX, e.clientY));
        setHovered(true);
      }}
      onPointerLeave={(e) => {
        setEdge(detectEdge(e.currentTarget, e.clientX, e.clientY));
        setHovered(false);
      }}
      className={`liquid-glass relative overflow-hidden rounded-2xl ${onClick ? "cursor-pointer" : ""} ${className}`}
    >
      <div className="relative z-0">{children}</div>
      <motion.div
        initial={false}
        animate={hovered ? { x: "0%", y: "0%", opacity: 1 } : { ...EDGE_OFFSET[edge], opacity: 0 }}
        transition={{ duration: 0.28, ease: EASE_OUT }}
        className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-end bg-[var(--bg-elevated)]/92 p-4 backdrop-blur-md"
      >
        {overlay}
      </motion.div>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * 7. MarkerHighlight (#281) — Animated highlighter sweep behind key phrase
 * -------------------------------------------------------------------------- */
export function MarkerHighlight({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-block px-1">
      <motion.span
        aria-hidden="true"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.65, ease: EASE_OUT, delay: 0.15 }}
        className="pointer-events-none absolute inset-x-0 bottom-0.5 h-[0.42em] origin-left rounded-sm bg-[var(--accent-soft)]"
      />
      <span className="relative z-10">{children}</span>
    </span>
  );
}

/* --------------------------------------------------------------------------
 * 8. QuoteShareReader (#220) — Editorial quote with copy/share actions
 * -------------------------------------------------------------------------- */
export function QuoteShareReader({
  quote,
  author,
}: {
  quote: string;
  author?: string;
}) {
  const [copied, setCopied] = useState(false);

  const copyQuote = async () => {
    try {
      await navigator.clipboard.writeText(`“${quote}”${author ? ` — ${author}` : ""}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const shareQuote = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ text: `“${quote}”${author ? ` — ${author}` : ""}` });
        return;
      } catch {
        // fallback to copy
      }
    }
    void copyQuote();
  };

  return (
    <blockquote className="liquid-glass rounded-3xl p-6">
      <p className="font-display-serif text-xl italic leading-relaxed text-[var(--fg)] sm:text-2xl">
        “{quote}”
      </p>
      <footer className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
        <span className="text-xs font-semibold text-[var(--accent)]">
          {author ?? "TeenSchools"}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={copyQuote}
            aria-label="Sao chép trích dẫn"
            className="btn-icon-only !h-8 !w-8 !min-h-[32px] !min-w-[32px]"
          >
            {copied ? <Check size={14} className="text-[var(--ok)]" /> : <Copy size={14} />}
          </button>
          <button
            type="button"
            onClick={shareQuote}
            aria-label="Chia sẻ trích dẫn"
            className="btn-icon-only !h-8 !w-8 !min-h-[32px] !min-w-[32px]"
          >
            <ShareNetwork size={14} />
          </button>
        </div>
      </footer>
    </blockquote>
  );
}

/* --------------------------------------------------------------------------
 * 9. TextScramble (#245) — Glyph decode animation on mount or hover
 * -------------------------------------------------------------------------- */
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789∑πΔλΩ";

export function TextScramble({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const [shown, setShown] = useState(text);
  const timerRef = useRef<number | null>(null);

  const scramble = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(text);
      return;
    }
    if (timerRef.current) window.clearInterval(timerRef.current);
    let step = 0;
    timerRef.current = window.setInterval(() => {
      step += 1.2;
      const out = text
        .split("")
        .map((ch, idx) => {
          if (ch === " ") return " ";
          if (idx < step) return text[idx];
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join("");
      setShown(out);
      if (step >= text.length && timerRef.current) {
        window.clearInterval(timerRef.current);
        setShown(text);
      }
    }, 18);
  };

  useEffect(() => {
    setShown(text);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [text]);

  return (
    <span onPointerEnter={scramble} className={`font-mono ${className}`}>
      {shown}
    </span>
  );
}

/* --------------------------------------------------------------------------
 * 10. ScrollDrawRoute (#318) — Scroll-drawn SVG path across milestone stops
 * -------------------------------------------------------------------------- */
export function ScrollDrawRoute({
  stops,
}: {
  stops: { num: string; title: string; detail: string }[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.8", "end 0.45"],
  });
  const pathLength = useTransform(scrollYProgress, [0, 1], [0.05, 1]);

  return (
    <div ref={ref} className="relative pl-8">
      <svg
        aria-hidden="true"
        viewBox="0 0 12 200"
        preserveAspectRatio="none"
        className="pointer-events-none absolute top-2 bottom-2 left-2 w-3"
      >
        <line x1="6" y1="0" x2="6" y2="200" stroke="var(--border-glass)" strokeWidth="2" />
        <motion.line
          x1="6"
          y1="0"
          x2="6"
          y2="200"
          stroke="var(--accent)"
          strokeWidth="2.5"
          style={{ pathLength }}
        />
      </svg>

      <div className="space-y-4">
        {stops.map((s) => (
          <div key={s.num} className="liquid-glass rounded-2xl p-4">
            <span className="font-mono text-[11px] font-bold text-[var(--accent)]">{s.num}</span>
            <h4 className="mt-1 text-sm font-bold text-[var(--fg)]">{s.title}</h4>
            <p className="mt-1 text-xs text-[var(--fg-muted)]">{s.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * 11. WaveLetters (#205) — Pointer-proximity vertical wave on characters
 * -------------------------------------------------------------------------- */
export function WaveLetters({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const chars = text.split("");

  return (
    <span
      onPointerLeave={() => setHoverIdx(null)}
      className={`inline-flex flex-wrap ${className}`}
    >
      {chars.map((ch, idx) => {
        const dist = hoverIdx === null ? 99 : Math.abs(hoverIdx - idx);
        const y = dist < 4 ? -(4 - dist) * 2.5 : 0;
        return (
          <motion.span
            key={idx}
            onPointerEnter={() => setHoverIdx(idx)}
            animate={{ y }}
            transition={{ type: "spring", stiffness: 450, damping: 20 }}
            className="inline-block whitespace-pre"
          >
            {ch}
          </motion.span>
        );
      })}
    </span>
  );
}
