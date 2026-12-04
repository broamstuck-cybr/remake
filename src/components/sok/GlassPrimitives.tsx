import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { CaretDown, CheckCircle, Info, WarningCircle, X } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";

/* --------------------------------------------------------------------------
 * 1. GlassTiltCard — 3D pointer tilt & specular spotlight (.glass-refract-card)
 * -------------------------------------------------------------------------- */
export interface GlassTiltCardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}

export function GlassTiltCard({ children, className = "", onClick }: GlassTiltCardProps) {
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / Math.max(1, r.width);
    const py = (e.clientY - r.top) / Math.max(1, r.height);
    el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    el.style.setProperty("--ry", `${((px - 0.5) * 6).toFixed(2)}deg`);
    el.style.setProperty("--rx", `${((0.5 - py) * 5).toFixed(2)}deg`);
  };

  const onLeave = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  return (
    <div
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onClick={onClick}
      className={`glass-refract-card liquid-glass p-5 ${onClick ? "cursor-pointer" : ""} ${className}`}
    >
      <div className="relative z-10">{children}</div>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * 2. GlassModal — Accessible liquid-glass dialog with Escape & scrim close
 * -------------------------------------------------------------------------- */
export interface GlassModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function GlassModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = "max-w-2xl",
}: GlassModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[65] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className={`glass-tray relative z-10 w-full ${maxWidthClass}`}
          >
            <div className="glass-core liquid-glass max-h-[85vh] overflow-hidden flex flex-col">
              <header className="flex items-start justify-between gap-4 border-b border-[var(--border)] px-6 py-4">
                <div>
                  <h2 className="font-display-serif text-xl font-semibold text-[var(--fg)]">{title}</h2>
                  {subtitle && <p className="mt-0.5 text-xs text-[var(--fg-muted)]">{subtitle}</p>}
                </div>
                <button
                  type="button"
                  aria-label="Đóng hộp thoại"
                  onClick={onClose}
                  className="btn-icon-only !h-9 !w-9 !min-h-[36px] !min-w-[36px]"
                >
                  <X size={16} />
                </button>
              </header>
              <div className="glass-scroll flex-1 overflow-y-auto p-6">{children}</div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/* --------------------------------------------------------------------------
 * 3. GlassAccordion — Smooth CSS Grid rows transition accordion
 * -------------------------------------------------------------------------- */
export interface GlassAccordionItem {
  id: string;
  title: string;
  meta?: string;
  content: ReactNode;
}

export interface GlassAccordionProps {
  items: GlassAccordionItem[];
  defaultOpenId?: string | null;
}

export function GlassAccordion({ items, defaultOpenId = null }: GlassAccordionProps) {
  const [openId, setOpenId] = useState<string | null>(defaultOpenId);

  return (
    <div className="space-y-2.5">
      {items.map((item) => {
        const open = openId === item.id;
        return (
          <div key={item.id} className="liquid-glass rounded-2xl">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpenId(open ? null : item.id)}
              className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left"
            >
              <div className="min-w-0">
                <div className="text-sm font-bold text-[var(--fg)]">{item.title}</div>
                {item.meta && <div className="mt-0.5 text-xs text-[var(--fg-muted)]">{item.meta}</div>}
              </div>
              <CaretDown
                size={16}
                weight="bold"
                className={`shrink-0 text-[var(--fg-muted)] transition-transform duration-300 ${
                  open ? "rotate-180 text-[var(--accent)]" : ""
                }`}
              />
            </button>

            <div className="glass-accordion-panel" data-open={open}>
              <div className="glass-accordion-inner">
                <div className="border-t border-[var(--border)] px-5 py-4 text-sm text-[var(--fg-muted)]">
                  {item.content}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * 4. GlassToastProvider & useToast — Liquid glass notification stack
 * -------------------------------------------------------------------------- */
export type ToastTone = "info" | "success" | "warn";

interface ToastEntry {
  id: number;
  title: string;
  message?: string;
  tone: ToastTone;
}

interface ToastContextValue {
  pushToast: (title: string, message?: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue>({
  pushToast: () => {},
});

export function useToast() {
  return useContext(ToastContext);
}

export function GlassToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);

  const pushToast = useCallback((title: string, message?: string, tone: ToastTone = "info") => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, title, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismiss = (id: number) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 bottom-20 z-[80] flex w-[min(360px,calc(100vw-32px))] flex-col gap-2 sm:bottom-6"
      >
        <AnimatePresence>
          {toasts.map((t) => {
            const Icon =
              t.tone === "success" ? CheckCircle : t.tone === "warn" ? WarningCircle : Info;
            const iconColor =
              t.tone === "success"
                ? "text-[var(--ok)]"
                : t.tone === "warn"
                  ? "text-[var(--warn)]"
                  : "text-[var(--signal)]";
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 14, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.95 }}
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
                className="liquid-glass pointer-events-auto flex items-start gap-3 rounded-2xl p-3.5 shadow-2xl"
              >
                <Icon size={20} weight="fill" className={`mt-0.5 shrink-0 ${iconColor}`} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-[var(--fg)]">{t.title}</div>
                  {t.message && <div className="mt-0.5 text-xs text-[var(--fg-muted)]">{t.message}</div>}
                </div>
                <button
                  type="button"
                  aria-label="Đóng thông báo"
                  onClick={() => dismiss(t.id)}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--fg-muted)] hover:text-[var(--fg)]"
                >
                  <X size={14} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

/* --------------------------------------------------------------------------
 * 5. GlassStepper — Multi-step pill progress stepper
 * -------------------------------------------------------------------------- */
export interface GlassStepperProps {
  steps: { id: string; label: string }[];
  activeIndex: number;
  onStepClick?: (index: number) => void;
}

export function GlassStepper({ steps, activeIndex, onStepClick }: GlassStepperProps) {
  return (
    <nav aria-label="Các bước thực hiện" className="flex flex-wrap items-center gap-2">
      {steps.map((step, i) => {
        const done = i < activeIndex;
        const current = i === activeIndex;
        return (
          <button
            key={step.id}
            type="button"
            disabled={!onStepClick}
            onClick={() => onStepClick?.(i)}
            aria-current={current ? "step" : undefined}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              current
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                : done
                  ? "border-[var(--signal)] bg-[var(--signal-soft)] text-[var(--signal)]"
                  : "border-[var(--border-glass)] bg-[var(--surface)] text-[var(--fg-muted)]"
            }`}
          >
            <span className="font-mono text-[11px] tabular-nums">{i + 1}</span>
            <span>{step.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

/* --------------------------------------------------------------------------
 * 6. CircularProgressRing — SVG progress ring with tabular label
 * -------------------------------------------------------------------------- */
export interface CircularProgressRingProps {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export function CircularProgressRing({
  value,
  max = 100,
  size = 64,
  strokeWidth = 5,
  label,
}: CircularProgressRingProps) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - pct / 100);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--border-glass)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={false}
          animate={{ strokeDashoffset: offset }}
          transition={{ type: "spring", stiffness: 220, damping: 24 }}
        />
      </svg>
      <span className="absolute font-mono text-xs font-bold text-[var(--fg)] tabular-nums">
        {label ?? `${Math.round(pct)}%`}
      </span>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * 7. NeonLeftRail — Sticky vertical outline rail (.neon-left-rail-item)
 * -------------------------------------------------------------------------- */
export interface NeonLeftRailProps {
  items: { id: string; label: string }[];
  activeId: string;
  onSelect: (id: string) => void;
}

export function NeonLeftRail({ items, activeId, onSelect }: NeonLeftRailProps) {
  return (
    <nav aria-label="Mục lục" className="sticky top-24 space-y-1">
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            data-active={active}
            onClick={() => onSelect(item.id)}
            className="neon-left-rail-item block w-full py-1.5 text-left text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}

/* --------------------------------------------------------------------------
 * 8. SkeletonGrid — Shimmer placeholder grid (.glass-skeleton)
 * -------------------------------------------------------------------------- */
export function SkeletonGrid({
  count = 6,
  columns = "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
}: {
  count?: number;
  columns?: string;
}) {
  return (
    <div className={`grid gap-4 ${columns}`} aria-busy="true" aria-label="Đang tải dữ liệu">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="glass-skeleton h-40 w-full rounded-2xl" />
      ))}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * 9. FourStateBoundary — Loading / Error / Empty / Content boundary
 * -------------------------------------------------------------------------- */
export interface FourStateBoundaryProps {
  loading?: boolean;
  error?: string | null;
  empty?: boolean;
  emptyTitle?: string;
  onRetry?: () => void;
  children: ReactNode;
}

export function FourStateBoundary({
  loading,
  error,
  empty,
  emptyTitle = "Chưa có dữ liệu phù hợp",
  onRetry,
  children,
}: FourStateBoundaryProps) {
  if (loading) return <SkeletonGrid count={3} />;

  if (error) {
    return (
      <div className="liquid-glass rounded-3xl p-8 text-center">
        <WarningCircle size={28} className="mx-auto text-[var(--danger)]" />
        <p className="mt-3 text-sm font-semibold text-[var(--fg)]">{error}</p>
        {onRetry && (
          <button type="button" onClick={onRetry} className="btn-glass btn-glass-accent mt-4 text-xs">
            Thử lại
          </button>
        )}
      </div>
    );
  }

  if (empty) {
    return (
      <div className="liquid-glass rounded-3xl p-8 text-center">
        <Info size={26} className="mx-auto text-[var(--fg-dim)]" />
        <p className="mt-2.5 text-sm font-medium text-[var(--fg-muted)]">{emptyTitle}</p>
      </div>
    );
  }

  return <>{children}</>;
}
