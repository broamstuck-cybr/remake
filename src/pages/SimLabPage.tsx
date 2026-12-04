import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowCounterClockwise,
  Atom,
  MagnifyingGlass,
  Pause,
  Play,
  Sliders,
  X,
} from "@phosphor-icons/react";
import simsData from "../data/sims.json";
import { Chips, Magnify, ThermalDial } from "../components/pinui";
import { DirectionAwareTile, FourStateBoundary, LineMaskReveal } from "../components/sok";

interface SimControlOption {
  value: number | string;
  label: string;
}

interface SimControlDef {
  key: string;
  label: string;
  value: number | string | boolean;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  type?: "toggle" | "select";
  options?: SimControlOption[];
}

interface SimCatalogItem {
  id: string;
  num: number;
  domain: string;
  group: string;
  grade: number;
  title: string;
  subtitle: string;
  badge: string;
  thumb: string;
  formulas: string[];
  guide: string;
  engine: string;
  controls: SimControlDef[];
}

interface SimMeterRow {
  label: string;
  val: string | number;
}

interface PhysicsEngine {
  controls?: SimControlDef[];
  init?: (st: Record<string, unknown>) => void;
  step: (st: Record<string, unknown>, pr: Record<string, unknown>, dt: number) => void;
  draw: (
    ctx: CanvasRenderingContext2D,
    st: Record<string, unknown>,
    pr: Record<string, unknown>,
    w: number,
    h: number,
    pal: Record<string, unknown>,
  ) => SimMeterRow[] | undefined;
}

declare global {
  interface Window {
    TS_PHYSICS_ENGINES?: Record<string, PhysicsEngine>;
    TSPhysicsUtil?: { pal: () => Record<string, unknown> };
  }
}

const SIM_SCRIPTS = [
  "/assets/js/physics-sims-1.js",
  "/assets/js/physics-sims-2.js",
  "/assets/js/sim-dc.js",
];

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-sim-src="${src}"]`);
    if (existing?.dataset.loaded === "1") {
      resolve();
      return;
    }
    const s = existing ?? document.createElement("script");
    s.src = src;
    s.async = false;
    s.dataset.simSrc = src;
    s.onload = () => {
      s.dataset.loaded = "1";
      resolve();
    };
    s.onerror = () => reject(new Error(`Không tải được ${src}`));
    if (!existing) document.body.appendChild(s);
  });
}

async function ensurePhysicsEngines(): Promise<Record<string, PhysicsEngine>> {
  const ready =
    window.TS_PHYSICS_ENGINES &&
    window.TS_PHYSICS_ENGINES["dd-vong-tron"] &&
    window.TS_PHYSICS_ENGINES["hn-phong-xa"] &&
    window.TS_PHYSICS_ENGINES["dien-mach-dc"];
  if (ready) return window.TS_PHYSICS_ENGINES!;
  for (const src of SIM_SCRIPTS) {
    try {
      await loadScript(src);
    } catch {
      await loadScript("." + src);
    }
  }
  return window.TS_PHYSICS_ENGINES ?? {};
}

function getCanvasPalette(): Record<string, unknown> {
  const isLight = document.documentElement.dataset.theme === "light";
  if (isLight) {
    return {
      light: true,
      bg: "#f4efe6",
      bg2: "#ece4d6",
      panel: "#fbf7ef",
      grid: "rgba(36, 28, 20, 0.09)",
      axis: "rgba(36, 28, 20, 0.45)",
      text: "#241c14",
      muted: "#6a6053",
      cyan: "#0f7a68",
      sky: "#2c5f7a",
      amber: "#b87a14",
      green: "#147a4b",
      rose: "#b8332a",
      purple: "#5d4a86",
      wall: "#d8cebd",
      wallStroke: "#a89a84",
    };
  }
  return (
    window.TSPhysicsUtil?.pal() ?? {
      light: false,
      bg: "#080a10",
      bg2: "#0d1018",
      panel: "#11141d",
      grid: "rgba(240, 234, 222, 0.08)",
      axis: "rgba(240, 234, 222, 0.42)",
      text: "#f0eade",
      muted: "#a49b8c",
      cyan: "#68c4b0",
      sky: "#8fb4c6",
      amber: "#e8b454",
      green: "#5bc48a",
      rose: "#eb7a70",
      purple: "#b49ad9",
      wall: "#20232c",
      wallStroke: "#4a4f5c",
    }
  );
}

const DOMAIN_OPTIONS = [
  { id: "all", label: "Tất cả" },
  ...simsData.domains.map((d) => ({ id: d.id, label: d.name })),
];

const GRADE_OPTIONS = [
  { id: "all", label: "Mọi khối" },
  { id: "10", label: "Lớp 10" },
  { id: "11", label: "Lớp 11" },
  { id: "12", label: "Lớp 12" },
];

export function SimLabPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialDomain = searchParams.get("domain") || "all";

  const [domainFilter, setDomainFilter] = useState<string>(
    DOMAIN_OPTIONS.some((d) => d.id === initialDomain) ? initialDomain : "all",
  );
  const [gradeFilter, setGradeFilter] = useState<string>("all");
  const [query, setQuery] = useState("");

  const [enginesLoading, setEnginesLoading] = useState(true);
  const [enginesError, setEnginesError] = useState<string | null>(null);
  const enginesRef = useRef<Record<string, PhysicsEngine>>({});

  const [activeSim, setActiveSim] = useState<SimCatalogItem | null>(null);
  const [params, setParams] = useState<Record<string, unknown>>({});
  const [playing, setPlaying] = useState(() =>
    typeof window !== "undefined" ? !window.matchMedia("(prefers-reduced-motion: reduce)").matches : true,
  );
  const [meters, setMeters] = useState<SimMeterRow[]>([]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const workbenchRef = useRef<HTMLElement>(null);
  const simStateRef = useRef<Record<string, unknown>>({});
  const paramsRef = useRef<Record<string, unknown>>({});
  const playingRef = useRef(playing);
  const viewRef = useRef({ w: 680, h: 420 });

  playingRef.current = playing;
  paramsRef.current = params;

  const sims = simsData.sims as SimCatalogItem[];

  const loadEngines = useCallback(async () => {
    setEnginesLoading(true);
    setEnginesError(null);
    try {
      const map = await ensurePhysicsEngines();
      enginesRef.current = map;
      setEnginesLoading(false);
    } catch (e) {
      setEnginesError(e instanceof Error ? e.message : "Không thể tải động cơ mô phỏng.");
      setEnginesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEngines();
  }, [loadEngines]);

  useEffect(() => {
    const d = searchParams.get("domain");
    if (d && DOMAIN_OPTIONS.some((x) => x.id === d)) setDomainFilter(d);
    const simId = searchParams.get("sim");
    if (simId && !enginesLoading) {
      const found = sims.find((s) => s.id === simId);
      if (found) openSim(found);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enginesLoading]);

  const filteredSims = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sims.filter((s) => {
      if (domainFilter !== "all" && s.domain !== domainFilter) return false;
      if (gradeFilter !== "all" && String(s.grade) !== gradeFilter) return false;
      if (q) {
        const hay = `${s.title} ${s.subtitle} ${s.badge} ${s.formulas.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sims, domainFilter, gradeFilter, query]);

  const activeControls = useMemo<SimControlDef[]>(() => {
    if (!activeSim) return [];
    const eng = enginesRef.current[activeSim.id];
    if (activeSim.controls && activeSim.controls.length > 0) return activeSim.controls;
    return eng?.controls ?? [];
  }, [activeSim]);

  const primaryDialControl = useMemo(() => {
    return activeControls.find(
      (c) => !c.type && typeof c.min === "number" && typeof c.max === "number",
    );
  }, [activeControls]);

  const drawCurrentFrame = useCallback(
    (simId: string) => {
      const canvas = canvasRef.current;
      const eng = enginesRef.current[simId];
      if (!canvas || !eng) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.save();
      const rows = eng.draw(
        ctx,
        simStateRef.current,
        paramsRef.current,
        viewRef.current.w,
        viewRef.current.h,
        getCanvasPalette(),
      );
      ctx.restore();
      if (rows) setMeters(rows);
    },
    [],
  );

  const sizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width || 680));
    const h = Math.round(w * 0.62);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.height = `${h}px`;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    viewRef.current = { w, h };
  }, []);

  const openSim = useCallback(
    (sim: SimCatalogItem) => {
      const eng = enginesRef.current[sim.id];
      if (!eng) return;
      const ctrls = sim.controls && sim.controls.length > 0 ? sim.controls : (eng.controls ?? []);
      const initPr: Record<string, unknown> = {};
      for (const c of ctrls) initPr[c.key] = c.value;
      paramsRef.current = initPr;
      setParams(initPr);

      const st: Record<string, unknown> = {};
      eng.init?.(st);
      simStateRef.current = st;
      setActiveSim(sim);

      window.requestAnimationFrame(() => {
        sizeCanvas();
        drawCurrentFrame(sim.id);
        workbenchRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    },
    [drawCurrentFrame, sizeCanvas],
  );

  const resetSim = useCallback(() => {
    if (!activeSim) return;
    const eng = enginesRef.current[activeSim.id];
    if (!eng) return;
    const initPr: Record<string, unknown> = {};
    for (const c of activeControls) initPr[c.key] = c.value;
    paramsRef.current = initPr;
    setParams(initPr);
    const st: Record<string, unknown> = {};
    eng.init?.(st);
    simStateRef.current = st;
    drawCurrentFrame(activeSim.id);
  }, [activeSim, activeControls, drawCurrentFrame]);

  useEffect(() => {
    if (!activeSim) return;
    const eng = enginesRef.current[activeSim.id];
    if (!eng) return;

    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (!playingRef.current) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      eng.step(simStateRef.current, paramsRef.current, dt);
      drawCurrentFrame(activeSim.id);
    };
    rafId = window.requestAnimationFrame(tick);

    const onResize = () => {
      sizeCanvas();
      drawCurrentFrame(activeSim.id);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
    };
  }, [activeSim, drawCurrentFrame, sizeCanvas]);

  const updateParam = (key: string, val: unknown) => {
    const next = { ...paramsRef.current, [key]: val };
    paramsRef.current = next;
    setParams(next);
    if (activeSim && !playingRef.current) {
      drawCurrentFrame(activeSim.id);
    }
  };

  const domainName = (id: string) =>
    simsData.domains.find((d) => d.id === id)?.name ?? "Vật lí";

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 pt-28 pb-24 md:px-6">
      <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
            Phòng Mô Phỏng Vật Lí
          </p>
          <h1 className="font-display-serif mt-2 text-3xl font-semibold text-[var(--fg)] sm:text-4xl">
            <LineMaskReveal lines={["28 Thí Nghiệm Tương Tác Trực Quan"]} />
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--fg-muted)]">
            Quan sát chuyển động, sóng, điện từ, nhiệt học và hạt nhân theo chương trình Vật lí 10, 11, 12.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <MagnifyingGlass
            size={16}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--fg-dim)]"
          />
          <input
            type="search"
            aria-label="Tìm mô phỏng vật lí"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm thí nghiệm..."
            className="glass-input !pl-10 text-xs"
          />
        </div>
      </header>

      {/* Active Workbench */}
      {activeSim && (
        <section ref={workbenchRef} className="mb-10">
          <div className="glass-tray">
            <div className="glass-core liquid-glass p-5 sm:p-6">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
                <div>
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    {domainName(activeSim.domain)} · Lớp {activeSim.grade} ·{" "}
                    {String(activeSim.num).padStart(2, "0")}/28
                  </span>
                  <h2 className="font-display-serif mt-1 text-2xl font-semibold text-[var(--fg)]">
                    {activeSim.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="btn-glass btn-glass-accent text-xs"
                  >
                    {playing ? <Pause size={15} weight="fill" /> : <Play size={15} weight="fill" />}
                    <span>{playing ? "Tạm dừng" : "Chạy tiếp"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetSim}
                    aria-label="Đặt lại thông số"
                    title="Đặt lại thông số"
                    className="btn-icon-only"
                  >
                    <ArrowCounterClockwise size={17} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSim(null)}
                    aria-label="Đóng bàn thí nghiệm"
                    title="Đóng bàn thí nghiệm"
                    className="btn-icon-only"
                  >
                    <X size={17} />
                  </button>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                {/* Canvas + Live meters */}
                <div className="space-y-4 lg:col-span-8">
                  <div className="overflow-hidden rounded-2xl border border-[var(--border-glass)] bg-[var(--bg)]">
                    <canvas ref={canvasRef} className="block w-full" />
                  </div>

                  {meters.length > 0 && (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      {meters.map((m) => (
                        <div
                          key={m.label}
                          className="rounded-xl border border-[var(--border-glass)] bg-[var(--surface)] p-3"
                        >
                          <div className="text-[11px] text-[var(--fg-muted)]">{m.label}</div>
                          <div className="mt-1 font-mono text-sm font-bold text-[var(--accent)] tabular-nums">
                            {m.val}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <p className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs leading-relaxed text-[var(--fg-muted)]">
                    {activeSim.guide}
                  </p>
                </div>

                {/* Controls + ThermalDial + Magnify formula */}
                <div className="space-y-4 lg:col-span-4">
                  {primaryDialControl && (
                    <div className="flex justify-center">
                      <ThermalDial
                        label={primaryDialControl.label}
                        value={Number(params[primaryDialControl.key] ?? primaryDialControl.value)}
                        min={primaryDialControl.min ?? 0}
                        max={primaryDialControl.max ?? 100}
                        step={primaryDialControl.step ?? 1}
                        unit={primaryDialControl.unit ?? ""}
                        onChange={(v) => updateParam(primaryDialControl.key, v)}
                      />
                    </div>
                  )}

                  <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--surface)] p-4">
                    <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-[var(--fg)]">
                      <Sliders size={15} className="text-[var(--accent)]" />
                      <span>Tham số điều chỉnh</span>
                    </div>
                    <div className="space-y-3.5">
                      {activeControls.map((ctrl) => {
                        const val = params[ctrl.key] ?? ctrl.value;
                        if (ctrl.type === "toggle") {
                          const checked = Boolean(val);
                          return (
                            <label
                              key={ctrl.key}
                              className="flex min-h-[40px] cursor-pointer items-center justify-between gap-2 text-xs font-medium text-[var(--fg)]"
                            >
                              <span>{ctrl.label}</span>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => updateParam(ctrl.key, e.target.checked)}
                                className="h-4 w-4 accent-[var(--accent)]"
                              />
                            </label>
                          );
                        }
                        if (ctrl.type === "select" && ctrl.options) {
                          return (
                            <div key={ctrl.key}>
                              <label className="mb-1 block text-xs font-medium text-[var(--fg-muted)]">
                                {ctrl.label}
                              </label>
                              <select
                                value={String(val)}
                                onChange={(e) => {
                                  const opt = ctrl.options!.find(
                                    (o) => String(o.value) === e.target.value,
                                  );
                                  updateParam(ctrl.key, opt ? opt.value : e.target.value);
                                }}
                                className="glass-select text-xs"
                              >
                                {ctrl.options.map((o) => (
                                  <option key={String(o.value)} value={String(o.value)}>
                                    {o.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        }
                        return (
                          <div key={ctrl.key}>
                            <div className="mb-1 flex items-center justify-between text-xs">
                              <span className="text-[var(--fg-muted)]">{ctrl.label}</span>
                              <span className="font-mono font-semibold text-[var(--accent)] tabular-nums">
                                {String(val)} {ctrl.unit ?? ""}
                              </span>
                            </div>
                            <input
                              type="range"
                              aria-label={ctrl.label}
                              min={ctrl.min ?? 0}
                              max={ctrl.max ?? 100}
                              step={ctrl.step ?? 1}
                              value={Number(val)}
                              onChange={(e) => updateParam(ctrl.key, Number(e.target.value))}
                              className="glass-range"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <Magnify
                    src={`/${activeSim.thumb}`}
                    title={activeSim.title}
                    formula={activeSim.formulas.join("  ·  ")}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Filters */}
      <section className="mb-6 space-y-3">
        <Chips
          ariaLabel="Lọc theo lĩnh vực"
          items={DOMAIN_OPTIONS.map((d) => ({
            id: d.id,
            label: d.label,
            count:
              d.id === "all" ? sims.length : sims.filter((s) => s.domain === d.id).length,
          }))}
          value={domainFilter}
          onChange={(id) => {
            setDomainFilter(id);
            setSearchParams((prev) => {
              const next = new URLSearchParams(prev);
              if (id === "all") next.delete("domain");
              else next.set("domain", id);
              return next;
            });
          }}
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Chips
            ariaLabel="Lọc theo khối lớp"
            items={GRADE_OPTIONS}
            value={gradeFilter}
            onChange={setGradeFilter}
          />
          <span className="font-mono text-xs text-[var(--fg-dim)] tabular-nums">
            {filteredSims.length}/{sims.length} mô hình
          </span>
        </div>
      </section>

      {/* Catalog Grid */}
      <FourStateBoundary
        loading={enginesLoading}
        error={enginesError}
        empty={filteredSims.length === 0}
        emptyTitle="Chưa có mô phỏng khớp bộ lọc hiện tại."
        onRetry={loadEngines}
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredSims.map((sim) => {
            const isSelected = activeSim?.id === sim.id;
            return (
              <DirectionAwareTile
                key={sim.id}
                onClick={() => openSim(sim)}
                className={`flex flex-col ${isSelected ? "ring-2 ring-[var(--accent)]" : ""}`}
                overlay={
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--accent-ink)]">
                      <Atom size={12} />
                      Mở mô phỏng
                    </span>
                    <p className="line-clamp-3 text-xs text-[var(--fg)]">{sim.subtitle}</p>
                    <p className="font-mono text-[10px] text-[var(--signal)]">
                      {sim.formulas[0] ?? ""}
                    </p>
                  </div>
                }
              >
                <div className="aspect-video w-full overflow-hidden bg-[var(--bg-elevated)]">
                  <img
                    src={`/${sim.thumb}`}
                    alt={sim.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className="font-mono text-[var(--accent)]">
                      {String(sim.num).padStart(2, "0")} · Lớp {sim.grade}
                    </span>
                    <span className="truncate text-[var(--fg-dim)]">{sim.badge}</span>
                  </div>
                  <h3 className="mt-1.5 line-clamp-2 text-sm font-semibold text-[var(--fg)]">
                    {sim.title}
                  </h3>
                </div>
              </DirectionAwareTile>
            );
          })}
        </div>
      </FourStateBoundary>
    </main>
  );
}

export default SimLabPage;
