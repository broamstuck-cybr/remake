import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowCounterClockwise,
  ArrowDown,
  ArrowsOut,
  CaretDown,
  Eye,
  Pause,
  Planet,
  Play,
  RocketLaunch,
  Sparkle,
} from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
// @ts-expect-error JS WebGL engine preserved from TeenSchools core
import { mountTeenSchoolsSolar3D } from "../../engines/solarSystem3d.js";

export interface SolarSystemBridgeProps {
  fullScreen?: boolean;
  onExploreClick?: () => void;
}

const PLANET_QUICK_ITEMS = [
  { id: "sun", eco: "Hệ sinh thái", astro: "Mặt Trời", to: "/khoa-hoc" },
  { id: "mercury", eco: "Scratch 3.0", astro: "Sao Thủy", to: "/phong-lab?mode=scratch" },
  { id: "venus", eco: "Toán học", astro: "Sao Kim", to: "/phong-thi?subject=maths" },
  { id: "earth", eco: "Vật lý", astro: "Trái Đất", to: "/phong-mo-phong" },
  { id: "mars", eco: "Tin học", astro: "Sao Hỏa", to: "/luyen-thi" },
  { id: "jupiter", eco: "Python", astro: "Sao Mộc", to: "/khoa-hoc/python" },
  { id: "saturn", eco: "Thuật toán", astro: "Sao Thổ", to: "/khoa-hoc" },
  { id: "uranus", eco: "EduFit AI", astro: "Sao Thiên Vương", to: "/edufit" },
  { id: "neptune", eco: "Giải trí", astro: "Sao Hải Vương", to: "/dau-truong-vat-ly" },
] as const;

type UniverseApi = {
  tsSolar3DSetMode?: (m: string) => void;
  tsSolar3DFocus?: (id: string) => void;
  tsSolar3DTogglePause?: () => void;
  tsSolar3DToggleFullscreen?: () => void;
};

/**
 * SolarSystemBridge
 * Full-viewport 3D Universe game-intro stage with automatic 3s Ecosystem <-> Astronomy cycle
 * and direct planet/subject navigation HUD.
 */
export function SolarSystemBridge({ fullScreen = false, onExploreClick }: SolarSystemBridgeProps) {
  const reduceMotion = useReducedMotion();
  const [mode, setMode] = useState<"ecosystem" | "astronomy">("ecosystem");
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    const cleanup = mountTeenSchoolsSolar3D({
      playIntro: true,
      initialMode: "ecosystem",
    }) as (() => void) | undefined;

    const onFocusChange = (ev: Event) => {
      const detail = (ev as CustomEvent<{ id?: string | null }>).detail;
      setFocusedId(detail?.id ?? null);
    };
    window.addEventListener("ts:solar-focus-change", onFocusChange);

    return () => {
      window.removeEventListener("ts:solar-focus-change", onFocusChange);
      cleanup?.();
    };
  }, []);

  // Automatically alternate Ecosystem <-> Astronomy every 3 seconds
  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => {
      setMode((prev) => {
        const next = prev === "ecosystem" ? "astronomy" : "ecosystem";
        (window as unknown as UniverseApi).tsSolar3DSetMode?.(next);
        return next;
      });
    }, 3000);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  const api = () => window as unknown as UniverseApi;

  const activePlanet = PLANET_QUICK_ITEMS.find((p) => p.id === focusedId);
  const primaryRoute = activePlanet?.to ?? "/phong-hoc";

  const focusPlanet = (id: string) => {
    setPickerOpen(false);
    api().tsSolar3DFocus?.(id);
  };

  return (
    <div id="tsHeroSection" className={fullScreen ? "relative w-full" : "glass-tray w-full"}>
      <div
        className={`relative w-full overflow-hidden bg-[var(--bg)] ${
          fullScreen ? "ts-solar-stage--fullscreen" : "glass-core ts-solar-stage bg-[var(--bg-elevated)]"
        }`}
      >
        <div id="tsHeroSlideSolar" className="is-active relative h-full w-full">
          {/* Concentric Orrery Hairlines */}
          <svg
            aria-hidden="true"
            viewBox="0 0 800 600"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
          >
            <circle cx="400" cy="300" r="110" fill="none" stroke="var(--border-glass)" strokeDasharray="3 6" />
            <circle cx="400" cy="300" r="185" fill="none" stroke="var(--border-glass)" />
            <circle cx="400" cy="300" r="255" fill="none" stroke="var(--border-glass)" strokeDasharray="2 8" />
          </svg>

          {/* 3D Canvas Mount + Projected Planet Labels */}
          <div id="tsSolar3DMount" className="ts-solar-canvas-wrap" />
          <div id="tsSolar3DLabels" className="ts-solar-labels" />

          {/* Soft vignette for legible overlay copy on top of deep starfield */}
          {fullScreen && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[var(--bg)] via-[var(--bg)]/55 to-transparent"
            />
          )}

          {/* Clean Fallback */}
          <div
            id="tsSolarCssFallback"
            style={{ display: "none" }}
            className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-[var(--fg-muted)]"
          >
            Trình duyệt chưa bật tăng tốc đồ họa 3D. Chọn mục học từ thanh điều hướng bên trên.
          </div>

          {/* Top-Left Functional Controls (replaces manual Ecosystem/Astronomy & Sparkle buttons) */}
          <div
            className={`absolute left-4 z-30 flex flex-wrap items-center gap-2 md:left-8 ${
              fullScreen ? "top-[84px]" : "top-3"
            }`}
          >
            <div className="relative flex items-center gap-1 rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)] p-1 backdrop-blur-xl">
              {/* Auto-morphing live status pill (switches every 3s) */}
              <div className="flex min-w-[106px] items-center justify-center gap-1.5 rounded-full bg-[var(--surface-raised)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={mode}
                    initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                    transition={{ duration: 0.28 }}
                    className="whitespace-nowrap"
                  >
                    {mode === "ecosystem" ? "Hệ sinh thái" : "Thiên văn"}
                  </motion.span>
                </AnimatePresence>
              </div>

              <button
                type="button"
                aria-expanded={pickerOpen}
                onClick={() => setPickerOpen((v) => !v)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold whitespace-nowrap text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface)] hover:text-[var(--fg)]"
              >
                <Planet size={15} weight="regular" className="text-[var(--signal)]" />
                <span>Chọn hành tinh</span>
                <CaretDown size={12} weight="bold" className={`transition-transform ${pickerOpen ? "rotate-180" : ""}`} />
              </button>

              <Link
                to={primaryRoute}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[var(--accent)] px-3.5 text-xs font-bold whitespace-nowrap text-[var(--accent-ink)] transition-transform hover:brightness-105 active:scale-95"
              >
                <RocketLaunch size={14} weight="fill" />
                <span>{activePlanet ? `Mở ${activePlanet.eco}` : "Vào học ngay"}</span>
              </Link>

              <button
                id="tsSolar3DResetBtn"
                type="button"
                onClick={() => focusPlanet("all")}
                aria-label="Toàn cảnh vũ trụ"
                title="Toàn cảnh"
                className="btn-icon-only !h-[34px] !w-[34px] !min-h-[34px] !min-w-[34px]"
              >
                <ArrowCounterClockwise size={15} weight="regular" />
              </button>

              {/* Quick Planet Dropdown */}
              <AnimatePresence>
                {pickerOpen && (
                  <motion.div
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.18 }}
                    className="liquid-glass absolute top-[calc(100%+8px)] left-0 z-40 grid w-[270px] grid-cols-1 gap-1 p-2 shadow-2xl"
                  >
                    {PLANET_QUICK_ITEMS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => focusPlanet(item.id)}
                        className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                          focusedId === item.id
                            ? "bg-[var(--accent-soft)] text-[var(--accent)] font-semibold"
                            : "text-[var(--fg)] hover:bg-[var(--surface-raised)]"
                        }`}
                      >
                        <span className="font-semibold">{mode === "ecosystem" ? item.eco : item.astro}</span>
                        <span className="text-[11px] text-[var(--fg-muted)]">
                          {mode === "ecosystem" ? item.astro : item.eco}
                        </span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Fullscreen Game-Intro Hero Overlay (Bottom-Left) */}
          {fullScreen && (
            <div className="pointer-events-none absolute bottom-6 left-4 z-20 max-w-xl md:bottom-10 md:left-8">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={mode}
                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.25 }}
                  className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]"
                >
                  {mode === "ecosystem" ? "01 · Hệ sinh thái học tập" : "01 · Vũ trụ thiên văn"}
                </motion.p>
              </AnimatePresence>

              <h1 className="mt-2 text-3xl leading-[1.1] font-bold tracking-tight text-[var(--fg)] sm:text-4xl lg:text-5xl">
                <span className="font-display-serif italic font-semibold text-[var(--accent)]">Học</span> Tương tác Mở
                <br />
                Tư duy{" "}
                <span className="font-display-serif italic font-semibold text-[var(--accent)]">Khoa học</span>
              </h1>

              {onExploreClick && (
                <button
                  type="button"
                  onClick={onExploreClick}
                  className="btn-glass pointer-events-auto mt-4 !min-h-[40px] !px-4 text-xs"
                >
                  <span>Khám phá lộ trình</span>
                  <ArrowDown size={15} weight="bold" />
                </button>
              )}
            </div>
          )}

          {/* Bottom-Right Floating Glass Control Dock (Icon-only chrome) */}
          <div
            id="tsSolar3DFullDock"
            className={`absolute right-4 z-20 flex items-center gap-1.5 rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)] p-1.5 backdrop-blur-xl md:right-8 ${
              fullScreen ? "bottom-6 md:bottom-10" : "bottom-3"
            }`}
          >
            <button
              id="tsSolar3DHorizonBtn"
              type="button"
              onClick={() => api().tsSolar3DFocus?.("horizon")}
              aria-label="Cận cảnh Trái Đất"
              title="Cận cảnh"
              className="btn-icon-only !h-9 !w-9 !min-h-[36px] !min-w-[36px]"
            >
              <Eye size={16} weight="regular" />
            </button>
            <button
              id="tsSolar3DPauseBtn"
              type="button"
              onClick={() => {
                api().tsSolar3DTogglePause?.();
                setPaused((v) => !v);
              }}
              aria-label={paused ? "Tiếp tục chuyển động" : "Tạm dừng chuyển động"}
              title={paused ? "Tiếp tục" : "Tạm dừng"}
              className="btn-icon-only !h-9 !w-9 !min-h-[36px] !min-w-[36px]"
            >
              {paused ? <Play size={16} weight="regular" /> : <Pause size={16} weight="regular" />}
            </button>
            <button
              id="tsSolar3DFsBtn"
              type="button"
              onClick={() => api().tsSolar3DToggleFullscreen?.()}
              aria-label="Mở toàn màn hình"
              title="Toàn màn hình"
              className="btn-icon-only !h-9 !w-9 !min-h-[36px] !min-w-[36px]"
            >
              <ArrowsOut size={16} weight="regular" />
            </button>
          </div>

          {/* Selected Planet Topic Liquid Glass Card */}
          <aside
            id="tsSolarTopicCard"
            className={`liquid-glass hidden absolute right-4 z-20 max-w-xs rounded-2xl p-4 md:right-8 ${
              fullScreen ? "bottom-24 md:bottom-28" : "bottom-3 left-3 right-auto"
            }`}
          >
            <span id="tsTopicCardBadge" className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
              <Sparkle size={12} /> Hành tinh
            </span>
            <h3 id="tsTopicCardTitle" className="mt-1 text-base font-bold text-[var(--fg)]" />
            <p id="tsTopicCardDesc" className="mt-1 text-xs leading-relaxed text-[var(--fg-muted)]" />
            <button id="tsTopicCardCta" type="button" className="btn-glass btn-glass-accent mt-3 !min-h-[36px] !px-3.5 !py-1.5 text-xs" />
          </aside>
        </div>
      </div>
    </div>
  );
}
