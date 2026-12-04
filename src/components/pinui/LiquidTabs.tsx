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
import { LayoutGroup, motion, type Transition } from "motion/react";
import "./liquid-tabs.css";

/**
 * Ported from PinUI `registry/liquid-tabs/LiquidTabs.tsx` (MIT):
 * Real SVG-goo (`feGaussianBlur` + `feColorMatrix`) folder-tab morphing strip
 * merging the active tab blob cleanly into the card body, with sliding underline
 * (`layoutId`) and keyboard Left/Right navigation.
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
  corner?: number;
  theme?: "light" | "dark";
}

const TAB_H = 48;
const BLOB_SPRING: Transition = { type: "spring", visualDuration: 0.55, bounce: 0.12 };

export function LiquidTabs({
  tabs,
  activeId,
  onChange,
  children,
  corner = 20,
  theme,
}: LiquidTabsProps) {
  const radius = Math.min(36, Math.max(8, corner));
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gooId = `pltabs-goo-${uid}`;

  const rootRef = useRef<HTMLDivElement>(null);
  const tabsScrollRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [blob, setBlob] = useState<{ x: number; w: number } | null>(null);

  const measure = useCallback(() => {
    const root = rootRef.current;
    const el = tabRefs.current[activeId];
    if (!root || !el) return;
    const r = root.getBoundingClientRect();
    const t = el.getBoundingClientRect();
    setBlob({ x: t.left - r.left, w: t.width });
  }, [activeId]);

  useLayoutEffect(() => {
    measure();
  }, [measure, tabs]);

  useEffect(() => {
    const ro = new ResizeObserver(measure);
    if (rootRef.current) ro.observe(rootRef.current);
    Object.values(tabRefs.current).forEach((el) => el && ro.observe(el));
    document.fonts?.ready.then(measure).catch(() => {});
    return () => ro.disconnect();
  }, [measure, tabs]);

  const onTabKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const nextIdx = (index + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    const nextTab = tabs[nextIdx];
    if (nextTab) {
      onChange(nextTab.id);
      tabRefs.current[nextTab.id]?.focus();
    }
  };

  const hasPanel = Boolean(children);
  const gooZoneHeight = hasPanel ? TAB_H + radius + 28 : TAB_H + 14;

  return (
    <LayoutGroup id={`pltabs-${uid}`}>
      <div
        ref={rootRef}
        className={`pltabs${hasPanel ? "" : " pltabs--stripOnly"}`}
        data-theme={theme}
      >
        {/* SVG goo filter: blur, then pull alpha back to a crisp liquid neck */}
        <svg aria-hidden="true" className="pltabs__defs">
          <defs>
            <filter id={gooId} x="-10%" y="-15%" width="120%" height="130%" colorInterpolationFilters="sRGB">
              <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur" />
              <feColorMatrix
                in="blur"
                mode="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8"
              />
            </filter>
          </defs>
        </svg>

        {/* Inactive tab strip behind the liquid active tab */}
        <div
          aria-hidden="true"
          className="pltabs__strip"
          style={{
            height: hasPanel ? TAB_H + radius : TAB_H - 6,
            borderRadius: hasPanel ? `${radius + 4}px ${radius + 4}px 0 0` : radius + 2,
          }}
        />

        {/* Goo surface merging active folder tab into panel body */}
        <div aria-hidden="true" className="pltabs__surface" style={{ borderRadius: radius + 2 }}>
          <div
            className="pltabs__gooLayer"
            style={{
              height: gooZoneHeight,
              filter: `url(#${gooId})`,
            }}
          >
            {hasPanel && (
              <div
                className="pltabs__body"
                style={{
                  top: TAB_H,
                  borderTopLeftRadius: radius + 2,
                  borderTopRightRadius: radius + 2,
                }}
              />
            )}
            {blob && (
              <motion.div
                className="pltabs__blob"
                style={{
                  height: hasPanel ? TAB_H + 18 : TAB_H,
                  borderRadius: radius,
                }}
                initial={false}
                animate={{ x: blob.x, width: blob.w }}
                transition={BLOB_SPRING}
              />
            )}
          </div>

          {hasPanel && (
            <div
              className="pltabs__bodyFill"
              style={{
                top: TAB_H + radius,
                borderBottomLeftRadius: radius + 2,
                borderBottomRightRadius: radius + 2,
              }}
            />
          )}
        </div>

        {/* Tab Bar */}
        <div className="pltabs__bar" style={{ height: TAB_H }}>
          <div
            ref={tabsScrollRef}
            role="tablist"
            aria-label="Chuyển mục"
            onScroll={measure}
            className="pltabs__tabs"
          >
            {tabs.map((tab, i) => {
              const isActive = tab.id === activeId;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => onChange(tab.id)}
                  onKeyDown={(e) => onTabKeyDown(e, i)}
                  className="pltabs__tab"
                  data-active={isActive}
                >
                  <span className="pltabs__tabLabel">
                    <span className="pltabs__tabText">{tab.label}</span>
                    {tab.badge && <span className="pltabs__badge">{tab.badge}</span>}
                  </span>

                  {isActive && (
                    <motion.span
                      layoutId="pltabs-underline"
                      className="pltabs__underline"
                      transition={BLOB_SPRING}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Panel Content */}
        {hasPanel && (
          <div role="tabpanel" className="pltabs__panel">
            {children}
          </div>
        )}
      </div>
    </LayoutGroup>
  );
}

export default LiquidTabs;
