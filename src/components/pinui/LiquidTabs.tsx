import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { LayoutGroup, motion } from "motion/react";

/**
 * Ported & adapted from PinUI `registry/liquid-tabs/LiquidTabs.tsx` (MIT):
 * Real SVG-goo (`feGaussianBlur` + `feColorMatrix`) sliding liquid tab pill
 * merging cleanly with the glass panel body, plus keyboard Left/Right navigation.
 */
export interface LiquidTabItem {
  id: string;
  label: string;
  badge?: string;
}

export interface LiquidTabsProps {
  tabs: LiquidTabItem[];
  activeId: string;
  onChange: (id: string) => void;
  children?: ReactNode;
}

const BLOB_SPRING = { type: "spring", visualDuration: 0.48, bounce: 0.14 } as const;

export function LiquidTabs({ tabs, activeId, onChange, children }: LiquidTabsProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gooId = `ts-ltabs-goo-${uid}`;
  const stripRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [blob, setBlob] = useState<{ x: number; w: number } | null>(null);

  const measure = useCallback(() => {
    const strip = stripRef.current;
    const el = tabRefs.current[activeId];
    if (!strip || !el) return;
    const sr = strip.getBoundingClientRect();
    const tr = el.getBoundingClientRect();
    setBlob({ x: tr.left - sr.left, w: tr.width });
  }, [activeId]);

  useLayoutEffect(() => {
    measure();
  }, [measure, tabs]);

  useEffect(() => {
    const ro = new ResizeObserver(measure);
    if (stripRef.current) ro.observe(stripRef.current);
    Object.values(tabRefs.current).forEach((el) => el && ro.observe(el));
    return () => ro.disconnect();
  }, [measure, tabs]);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const nextIdx = (index + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    const nextTab = tabs[nextIdx];
    if (nextTab) {
      onChange(nextTab.id);
      tabRefs.current[nextTab.id]?.focus();
    }
  };

  return (
    <LayoutGroup id={`lt-${uid}`}>
      <div className="w-full">
        {/* Gooey SVG filter */}
        <svg aria-hidden="true" width="0" height="0" className="pointer-events-none absolute opacity-0">
          <defs>
            <filter id={gooId} x="-10%" y="-20%" width="120%" height="140%" colorInterpolationFilters="sRGB">
              <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -8"
              />
            </filter>
          </defs>
        </svg>

        {/* Tab Strip with SVG-goo active blob */}
        <div
          ref={stripRef}
          role="tablist"
          aria-label="Chuyển mục"
          className="relative inline-flex max-w-full flex-wrap items-center gap-1 overflow-x-auto rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass)] p-1.5 backdrop-blur-xl"
        >
          {/* Gooey background layer */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ filter: `url(#${gooId})` }}
          >
            {blob && (
              <motion.div
                initial={false}
                animate={{ x: blob.x, width: blob.w }}
                transition={BLOB_SPRING}
                className="absolute top-1.5 bottom-1.5 left-0 rounded-xl bg-[var(--accent)]"
              />
            )}
          </div>

          {tabs.map((tab, i) => {
            const active = tab.id === activeId;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[tab.id] = el;
                }}
                type="button"
                role="tab"
                aria-selected={active}
                tabIndex={active ? 0 : -1}
                onClick={() => onChange(tab.id)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={`relative z-10 inline-flex min-h-[38px] items-center gap-2 rounded-xl px-4 text-xs font-semibold whitespace-nowrap transition-colors ${
                  active ? "text-[var(--accent-ink)]" : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                      active
                        ? "bg-black/15 text-[var(--accent-ink)]"
                        : "bg-[var(--surface-raised)] text-[var(--fg-dim)]"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Panel */}
        {children && (
          <div role="tabpanel" className="mt-4">
            {children}
          </div>
        )}
      </div>
    </LayoutGroup>
  );
}

export default LiquidTabs;
