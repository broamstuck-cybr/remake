import { useRef, useState, type ReactNode } from "react";
import { BookOpen, Minus, Plus } from "@phosphor-icons/react";

/**
 * Ported & adapted from PinUI `registry/reader-card/ReaderCard.tsx` (MIT):
 * Clean editorial reading container with font-size steppers and live scroll progress bar.
 */
export interface ReaderCardProps {
  title: string;
  meta?: string;
  badge?: string;
  children: ReactNode;
}

const FONT_SIZES = [14, 15, 16, 17, 19] as const;

export function ReaderCard({ title, meta, badge, children }: ReaderCardProps) {
  const [sizeIdx, setSizeIdx] = useState(2);
  const [progress, setProgress] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    setProgress(max > 0 ? Math.min(100, Math.round((el.scrollTop / max) * 100)) : 0);
  };

  return (
    <article className="glass-tray w-full">
      <div className="glass-core liquid-glass overflow-hidden">
        {/* Header Toolbar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                <BookOpen size={15} />
              </span>
              {badge && (
                <span className="rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--signal)]">
                  {badge}
                </span>
              )}
              {meta && <span className="text-xs text-[var(--fg-muted)]">{meta}</span>}
            </div>
            <h2 className="font-display-serif mt-2 text-xl font-semibold text-[var(--fg)] sm:text-2xl">
              {title}
            </h2>
          </div>

          {/* Type size controls + Progress */}
          <div className="flex items-center gap-2 rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-2.5 py-1">
            <button
              type="button"
              aria-label="Giảm cỡ chữ"
              disabled={sizeIdx === 0}
              onClick={() => setSizeIdx((i) => Math.max(0, i - 1))}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--fg-muted)] hover:text-[var(--fg)] disabled:opacity-40"
            >
              <Minus size={14} />
            </button>
            <span className="font-mono text-[11px] font-semibold text-[var(--fg)] tabular-nums">
              {FONT_SIZES[sizeIdx]}px
            </span>
            <button
              type="button"
              aria-label="Tăng cỡ chữ"
              disabled={sizeIdx === FONT_SIZES.length - 1}
              onClick={() => setSizeIdx((i) => Math.min(FONT_SIZES.length - 1, i + 1))}
              className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--fg-muted)] hover:text-[var(--fg)] disabled:opacity-40"
            >
              <Plus size={14} />
            </button>
            <span className="mx-1 h-4 w-px bg-[var(--border)]" />
            <span className="font-mono text-[11px] text-[var(--accent)] tabular-nums">{progress}%</span>
          </div>
        </header>

        {/* Scroll Progress Strip */}
        <div className="h-0.5 w-full bg-[var(--border)]">
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Reading Body */}
        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="glass-scroll max-h-[65vh] overflow-y-auto px-5 py-6 leading-relaxed text-[var(--fg)] sm:px-8"
          style={{ fontSize: `${FONT_SIZES[sizeIdx]}px` }}
        >
          {children}
        </div>
      </div>
    </article>
  );
}

export default ReaderCard;
