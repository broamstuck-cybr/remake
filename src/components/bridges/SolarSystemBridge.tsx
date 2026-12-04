import { useEffect, useState } from "react";
import { ArrowsOut, ArrowCounterClockwise, Eye, Pause, Play, Sparkle } from "@phosphor-icons/react";
// @ts-expect-error JS WebGL engine preserved from TeenSchools core
import { mountTeenSchoolsSolar3D } from "../../engines/solarSystem3d.js";

/**
 * SolarSystemBridge
 * Renders all 15+ contract DOM IDs required by solarSystem3d.js inside a clean Liquid Glass frame,
 * keeping 100% of the photorealistic WebGL2 shaders & centered 8-planet Ecosystem Intro intact.
 */
export function SolarSystemBridge() {
  const [mode, setMode] = useState<"solar" | "ecosystem">("ecosystem");

  useEffect(() => {
    const cleanup = mountTeenSchoolsSolar3D({
      playIntro: true,
      initialMode: "ecosystem",
    }) as (() => void) | undefined;
    return () => {
      cleanup?.();
    };
  }, []);

  const switchMode = (next: "solar" | "ecosystem") => {
    setMode(next);
    const fn = (window as unknown as { tsSolar3DSetMode?: (m: string) => void }).tsSolar3DSetMode;
    fn?.(next);
  };

  const replayIntro = () => {
    const fn = (window as unknown as { tsSolar3DReplayIntro?: () => void }).tsSolar3DReplayIntro;
    fn?.();
  };

  return (
    <div id="tsHeroSection" className="glass-tray w-full">
      <div className="glass-core ts-solar-stage bg-[var(--bg-elevated)]">
        <div id="tsHeroSlideSolar" className="is-active relative h-full w-full">
          {/* Concentric Orrery Hairlines (threeui/backgrounds/orrery) */}
          <svg
            aria-hidden="true"
            viewBox="0 0 800 600"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
          >
            <circle cx="400" cy="300" r="110" fill="none" stroke="var(--border-glass)" strokeDasharray="3 6" />
            <circle cx="400" cy="300" r="185" fill="none" stroke="var(--border-glass)" />
            <circle cx="400" cy="300" r="255" fill="none" stroke="var(--border-glass)" strokeDasharray="2 8" />
          </svg>

          {/* 3D Canvas Mount + Projected Labels */}
          <div id="tsSolar3DMount" className="ts-solar-canvas-wrap" />
          <div id="tsSolar3DLabels" className="ts-solar-labels" />

          {/* Clean WebGL Fallback */}
          <div
            id="tsSolarCssFallback"
            style={{ display: "none" }}
            className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-[var(--fg-muted)]"
          >
            Trình duyệt chưa bật tăng tốc đồ họa 3D. Chọn hành tinh từ thanh điều hướng bên dưới.
          </div>

          {/* Top Floating Glass Mode Switch + Replay Intro */}
          <div className="absolute top-3 left-3 z-20 flex items-center gap-1 rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)] p-1 backdrop-blur-md">
            <button
              id="tsTabBtnOrbit"
              type="button"
              onClick={() => switchMode("ecosystem")}
              className={`min-h-[34px] rounded-full px-3 text-xs font-semibold transition-colors ${
                mode === "ecosystem" ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
            >
              Hệ sinh thái
            </button>
            <button
              id="tsTabBtnSolar"
              type="button"
              onClick={() => switchMode("solar")}
              className={`min-h-[34px] rounded-full px-3 text-xs font-semibold transition-colors ${
                mode === "solar" ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
            >
              Thiên văn
            </button>
            <button
              id="tsSolar3DReplayBtn"
              type="button"
              onClick={replayIntro}
              aria-label="Xem lại Intro"
              title="Xem lại Intro"
              className="btn-icon-only !h-[34px] !w-[34px] !min-h-[34px] !min-w-[34px]"
            >
              <Sparkle size={15} weight="fill" />
            </button>
          </div>

          {/* Bottom-Right Floating Glass Control Dock (Icon-only chrome) */}
          <div
            id="tsSolar3DFullDock"
            className="absolute right-3 bottom-3 z-20 flex items-center gap-1.5 rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)] p-1.5 backdrop-blur-md"
          >
            <button
              id="tsSolar3DHorizonBtn"
              type="button"
              aria-label="Cận cảnh Trái Đất"
              title="Cận cảnh"
              className="btn-icon-only !h-9 !w-9 !min-h-[36px] !min-w-[36px]"
            >
              <Eye size={16} weight="regular" />
            </button>
            <button
              id="tsSolar3DPauseBtn"
              type="button"
              aria-label="Tạm dừng hoặc tiếp tục quay"
              title="Quay / Dừng"
              className="btn-icon-only !h-9 !w-9 !min-h-[36px] !min-w-[36px]"
            >
              <Pause size={16} weight="regular" className="hidden data-[state=playing]:block" />
              <Play size={16} weight="regular" />
            </button>
            <button
              id="tsSolar3DResetBtn"
              type="button"
              aria-label="Đặt lại góc nhìn"
              title="Toàn cảnh"
              className="btn-icon-only !h-9 !w-9 !min-h-[36px] !min-w-[36px]"
            >
              <ArrowCounterClockwise size={16} weight="regular" />
            </button>
            <button
              id="tsSolar3DFsBtn"
              type="button"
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
            className="liquid-glass hidden absolute bottom-3 left-3 z-20 max-w-xs rounded-2xl p-4"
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
