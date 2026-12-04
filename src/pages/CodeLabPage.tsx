import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowCounterClockwise,
  ArrowDown,
  ArrowUp,
  Check,
  Code,
  Copy,
  Cube,
  DownloadSimple,
  FloppyDisk,
  FolderOpen,
  Pause,
  Play,
  TerminalWindow,
  Trash,
} from "@phosphor-icons/react";
import templatesData from "../data/python-templates.json";
import {
  isPyodideReady,
  loadPyodideRuntime,
  runPythonBrowser,
  runWithPyodide,
  type PythonRunResult,
  type TurtleState,
  type TurtleStroke,
} from "../engines/pythonRunner";
import { getLabProjects, saveLabProject, type SavedLabProject } from "../lib/storage";
import { Chips, LiquidTabs } from "../components/pinui";
import { LineMaskReveal, useToast } from "../components/sok";

type LabMode = "python" | "scratch";
type TemplateKey = keyof typeof templatesData;

const TEMPLATE_META: { id: TemplateKey; label: string; stdin: string }[] = [
  { id: "hello", label: "Nhập xuất", stdin: "Minh Anh\n2010" },
  { id: "ifelse", label: "Rẽ nhánh", stdin: "8.7" },
  { id: "loops", label: "Vòng lặp", stdin: "10" },
  { id: "lists", label: "Danh sách", stdin: "" },
  { id: "functions", label: "Hàm def", stdin: "17" },
  { id: "turtle_spiral", label: "Rùa xoắn ốc", stdin: "" },
  { id: "turtle_banner", label: "Chữ chạy", stdin: "" },
];

interface ScratchBlock {
  id: string;
  type: "pen" | "move" | "turn" | "color";
  value: number | boolean | string;
}

const SCRATCH_PRESETS: Record<string, { label: string; blocks: Omit<ScratchBlock, "id">[] }> = {
  square: {
    label: "Hình vuông",
    blocks: [
      { type: "pen", value: true },
      { type: "color", value: "#e8b454" },
      { type: "move", value: 90 },
      { type: "turn", value: 90 },
      { type: "move", value: 90 },
      { type: "turn", value: 90 },
      { type: "move", value: 90 },
      { type: "turn", value: 90 },
      { type: "move", value: 90 },
    ],
  },
  hex: {
    label: "Lục giác",
    blocks: [
      { type: "pen", value: true },
      { type: "color", value: "#68c4b0" },
      ...Array.from({ length: 6 }, () => [
        { type: "move" as const, value: 75 },
        { type: "turn" as const, value: 60 },
      ]).flat(),
    ],
  },
  star: {
    label: "Ngôi sao",
    blocks: [
      { type: "pen", value: true },
      { type: "color", value: "#e8b454" },
      ...Array.from({ length: 5 }, () => [
        { type: "move" as const, value: 120 },
        { type: "turn" as const, value: 144 },
      ]).flat(),
    ],
  },
};

const PALETTE_COLORS = ["#e8b454", "#68c4b0", "#eb7a70", "#9cc5ff", "#f3efe6"];

function uid(): string {
  return Math.random().toString(36).slice(2, 9);
}

function withIds(list: Omit<ScratchBlock, "id">[]): ScratchBlock[] {
  return list.map((b) => ({ ...b, id: uid() }));
}

function drawTurtleScene(
  canvas: HTMLCanvasElement,
  strokes: TurtleStroke[],
  state: TurtleState,
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;

  ctx.fillStyle = state.bgcolor || "#090d16";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.06)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = cx % 40; x < w; x += 40) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = cy % 40; y < h; y += 40) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, h);
  ctx.moveTo(0, cy);
  ctx.lineTo(w, cy);
  ctx.stroke();

  for (const s of strokes) {
    if (s.kind === "line" && s.x2 !== undefined && s.y2 !== undefined) {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.width;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(cx + s.x1, cy - s.y1);
      ctx.lineTo(cx + s.x2, cy - s.y2);
      ctx.stroke();
    } else if (s.kind === "dot") {
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(cx + s.x1, cy - s.y1, (s.size ?? 6) / 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.kind === "text" && s.text) {
      ctx.fillStyle = s.color;
      ctx.font = s.font ?? '600 15px "Montserrat", sans-serif';
      ctx.textAlign = (s.align as CanvasTextAlign) ?? "left";
      ctx.textBaseline = "middle";
      ctx.fillText(s.text, cx + s.x1, cy - s.y1);
    }
  }

  if (state.visible) {
    const rad = (-state.heading * Math.PI) / 180;
    const tx = cx + state.x;
    const ty = cy - state.y;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(rad);
    ctx.fillStyle = "#e8b454";
    ctx.strokeStyle = "#090d16";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, 7);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-8, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function CodeLabPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { pushToast } = useToast();

  const initialMode: LabMode = searchParams.get("mode") === "scratch" ? "scratch" : "python";
  const paramTpl = searchParams.get("template") as TemplateKey | null;
  const validTpl: TemplateKey = paramTpl && paramTpl in templatesData ? paramTpl : "hello";

  const [mode, setMode] = useState<LabMode>(initialMode);
  const [selectedTpl, setSelectedTpl] = useState<TemplateKey>(validTpl);
  const [code, setCode] = useState<string>(templatesData[validTpl]);
  const [stdin, setStdin] = useState<string>(
    TEMPLATE_META.find((t) => t.id === validTpl)?.stdin ?? "",
  );
  const [result, setResult] = useState<PythonRunResult | null>(null);
  const [stageTab, setStageTab] = useState<"console" | "turtle">("console");
  const [pyodideState, setPyodideState] = useState<"idle" | "loading" | "ready">(
    isPyodideReady() ? "ready" : "idle",
  );
  const [usePyodide, setUsePyodide] = useState(false);
  const [copied, setCopied] = useState(false);
  const [timerActive, setTimerActive] = useState(false);

  const [projectName, setProjectName] = useState("Bài thực hành Python");
  const [savedProjects, setSavedProjects] = useState<SavedLabProject[]>(() => getLabProjects());

  // Scratch state
  const [blocks, setBlocks] = useState<ScratchBlock[]>(() => withIds(SCRATCH_PRESETS.square.blocks));
  const [scratchRunning, setScratchRunning] = useState(false);
  const [scratchMeters, setScratchMeters] = useState({ distance: 0, drawn: 0 });

  const pyCanvasRef = useRef<HTMLCanvasElement>(null);
  const scratchCanvasRef = useRef<HTMLCanvasElement>(null);
  const timerRef = useRef<number | null>(null);
  const scratchCancelRef = useRef(false);

  useEffect(() => {
    const m = searchParams.get("mode");
    if (m === "scratch" || m === "python") setMode(m);
    const tpl = searchParams.get("template") as TemplateKey | null;
    if (tpl && tpl in templatesData) {
      setSelectedTpl(tpl);
      setCode(templatesData[tpl]);
      setStdin(TEMPLATE_META.find((t) => t.id === tpl)?.stdin ?? "");
    }
  }, [searchParams]);

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setTimerActive(false);
  }, []);

  useEffect(() => stopTimer, [stopTimer]);

  const handleSelectTemplate = (id: string) => {
    const key = id as TemplateKey;
    if (!(key in templatesData)) return;
    stopTimer();
    setSelectedTpl(key);
    setCode(templatesData[key]);
    setStdin(TEMPLATE_META.find((t) => t.id === key)?.stdin ?? "");
    if (key.startsWith("turtle")) setStageTab("turtle");
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("template", key);
      return next;
    });
  };

  const handleRunPython = async () => {
    stopTimer();
    if (usePyodide && pyodideState === "ready") {
      const res = await runWithPyodide(code, stdin);
      setResult(res);
      setStageTab("console");
      return;
    }

    const res = runPythonBrowser(code, stdin);
    setResult(res);
    if (res.turtleStrokes.length > 0 || code.includes("import turtle")) {
      setStageTab("turtle");
    } else {
      setStageTab("console");
    }

    if (pyCanvasRef.current) {
      drawTurtleScene(pyCanvasRef.current, res.turtleStrokes, res.turtleState);
    }

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (res.hasTimer && res.stepTimer && !prefersReduced) {
      setTimerActive(true);
      let ticks = 0;
      const tick = () => {
        if (!res.stepTimer || ticks > 240) {
          setTimerActive(false);
          return;
        }
        ticks++;
        const next = res.stepTimer();
        if (!next) {
          setTimerActive(false);
          return;
        }
        if (pyCanvasRef.current) {
          drawTurtleScene(pyCanvasRef.current, next.strokes, next.state);
        }
        timerRef.current = window.setTimeout(tick, next.delayMs);
      };
      timerRef.current = window.setTimeout(tick, 45);
    }
  };

  useEffect(() => {
    if (stageTab === "turtle" && pyCanvasRef.current && result) {
      drawTurtleScene(pyCanvasRef.current, result.turtleStrokes, result.turtleState);
    }
  }, [stageTab, result]);

  const handleLoadPyodide = async () => {
    if (pyodideState !== "idle") return;
    setPyodideState("loading");
    try {
      await loadPyodideRuntime();
      setPyodideState("ready");
      setUsePyodide(true);
      pushToast("Pyodide 3.12 sẵn sàng", "Đã nạp trình thông dịch Python đầy đủ.", "success");
    } catch (err) {
      setPyodideState("idle");
      pushToast(
        "Chưa nạp được Pyodide",
        err instanceof Error ? err.message : "Kiểm tra kết nối mạng.",
        "warn",
      );
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      pushToast("Không thể sao chép", undefined, "warn");
    }
  };

  const handleEditorKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = code.slice(0, start) + "    " + code.slice(end);
      setCode(next);
      window.requestAnimationFrame(() => {
        el.selectionStart = start + 4;
        el.selectionEnd = start + 4;
      });
    } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      void handleRunPython();
    }
  };

  const handleSaveProject = () => {
    const cleanName = projectName.trim() || "Dự án chưa đặt tên";
    const payload =
      mode === "python" ? code : JSON.stringify(blocks.map(({ type, value }) => ({ type, value })));
    const next = saveLabProject({
      id: `${mode}_${cleanName.toLowerCase().replace(/\s+/g, "_")}`,
      name: cleanName,
      mode,
      code: payload,
      updatedAt: new Date().toLocaleDateString("vi-VN"),
    });
    setSavedProjects(next);
    pushToast("Đã lưu dự án", cleanName, "success");
  };

  const handleLoadProject = (proj: SavedLabProject) => {
    stopTimer();
    setProjectName(proj.name);
    setMode(proj.mode);
    if (proj.mode === "python") {
      setCode(proj.code);
    } else {
      try {
        const parsed = JSON.parse(proj.code) as Omit<ScratchBlock, "id">[];
        setBlocks(withIds(parsed));
      } catch {
        setBlocks([]);
      }
    }
    pushToast("Đã mở dự án", proj.name, "info");
  };

  // Scratch runner
  const drawScratchFrame = useCallback((strokes: TurtleStroke[], state: TurtleState) => {
    if (scratchCanvasRef.current) {
      drawTurtleScene(scratchCanvasRef.current, strokes, state);
    }
  }, []);

  useEffect(() => {
    if (mode === "scratch" && scratchCanvasRef.current) {
      drawScratchFrame([], {
        x: 0,
        y: -30,
        heading: 90,
        penDown: false,
        color: "#e8b454",
        fillColor: "#e8b454",
        width: 2.5,
        visible: true,
        bgcolor: "#090d16",
        speed: 6,
      });
    }
    return () => {
      scratchCancelRef.current = true;
    };
  }, [mode, drawScratchFrame]);

  const handleRunScratch = async () => {
    if (scratchRunning) {
      scratchCancelRef.current = true;
      setScratchRunning(false);
      return;
    }
    scratchCancelRef.current = false;
    setScratchRunning(true);

    const state: TurtleState = {
      x: 0,
      y: -30,
      heading: 90,
      penDown: false,
      color: "#e8b454",
      fillColor: "#e8b454",
      width: 2.5,
      visible: true,
      bgcolor: "#090d16",
      speed: 6,
    };
    const strokes: TurtleStroke[] = [];
    let distance = 0;
    let drawn = 0;
    drawScratchFrame(strokes, state);

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

    for (const block of blocks) {
      if (scratchCancelRef.current) break;
      if (block.type === "pen") {
        state.penDown = Boolean(block.value);
        if (!prefersReduced) await wait(120);
        continue;
      }
      if (block.type === "color") {
        state.color = String(block.value);
        continue;
      }
      if (block.type === "turn") {
        state.heading -= Number(block.value);
        drawScratchFrame(strokes, state);
        if (!prefersReduced) await wait(140);
        continue;
      }
      const dist = Number(block.value);
      const rad = (state.heading * Math.PI) / 180;
      const steps = prefersReduced ? 1 : 8;
      const stepDist = dist / steps;
      for (let s = 0; s < steps; s++) {
        if (scratchCancelRef.current) break;
        const nx = state.x + Math.cos(rad) * stepDist;
        const ny = state.y + Math.sin(rad) * stepDist;
        if (state.penDown) {
          strokes.push({ kind: "line", x1: state.x, y1: state.y, x2: nx, y2: ny, color: state.color, width: state.width });
          if (s === 0) drawn += 1;
        }
        state.x = nx;
        state.y = ny;
        distance += Math.abs(stepDist);
        drawScratchFrame(strokes, state);
        if (!prefersReduced) await wait(16);
      }
      setScratchMeters({ distance: Math.round(distance), drawn });
    }
    setScratchMeters({ distance: Math.round(distance), drawn });
    setScratchRunning(false);
  };

  const handleConvertScratchToPython = () => {
    const lines = [
      "import turtle",
      "t = turtle.Turtle()",
      'turtle.bgcolor("#090d16")',
      "t.setheading(90)",
      "t.goto(0, -30)",
    ];
    for (const b of blocks) {
      if (b.type === "pen") lines.push(b.value ? "t.pendown()" : "t.penup()");
      else if (b.type === "color") lines.push(`t.pencolor("${b.value}")`);
      else if (b.type === "turn") {
        const deg = Number(b.value);
        lines.push(deg >= 0 ? `t.right(${deg})` : `t.left(${Math.abs(deg)})`);
      } else {
        lines.push(`t.forward(${Number(b.value)})`);
      }
    }
    lines.push("turtle.done()");
    setCode(lines.join("\n"));
    setMode("python");
    setStageTab("turtle");
    pushToast("Đã chuyển sang Python", "Nhấn Chạy code để xem đồ họa Rùa.", "success");
  };

  const blockLabel = (b: ScratchBlock) => {
    if (b.type === "pen") return b.value ? "Hạ bút vẽ" : "Nhấc bút lên";
    if (b.type === "color") return `Màu bút ${b.value}`;
    if (b.type === "turn") return Number(b.value) >= 0 ? `Xoay phải ${b.value}°` : `Xoay trái ${Math.abs(Number(b.value))}°`;
    return `Đi thẳng ${b.value} bước`;
  };

  const lineCount = useMemo(() => code.split("\n").length, [code]);

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 pt-28 pb-24 md:px-6">
      <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
            Phòng Lab Lập Trình
          </p>
          <h1 className="font-display-serif mt-2 text-3xl font-semibold text-[var(--fg)] sm:text-4xl">
            <LineMaskReveal lines={["Thực hành Python 3 & Khối lệnh Scratch"]} />
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--fg-muted)]">
            Chạy trực tiếp trên trình duyệt không cần cài đặt, hỗ trợ dữ liệu vào, đồ họa Rùa và lưu bài làm trên máy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            aria-label="Tên dự án"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="Tên dự án..."
            className="glass-input !w-48 text-xs"
          />
          <button
            type="button"
            onClick={handleSaveProject}
            aria-label="Lưu dự án"
            title="Lưu dự án"
            className="btn-icon-only"
          >
            <FloppyDisk size={18} />
          </button>
        </div>
      </header>

      <LiquidTabs
        tabs={[
          { id: "python", label: "Python 3", badge: `${lineCount} dòng` },
          { id: "scratch", label: "Scratch 3.0", badge: `${blocks.length} khối` },
        ]}
        activeId={mode}
        onChange={(id) => {
          stopTimer();
          setMode(id as LabMode);
          setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set("mode", id);
            return next;
          });
        }}
      >
        {mode === "python" ? (
          <div className="space-y-5 pt-2">
            {/* Template chips + Pyodide switch */}
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <Chips
                ariaLabel="Chọn mẫu Python"
                items={TEMPLATE_META.map((t) => ({ id: t.id, label: t.label }))}
                value={selectedTpl}
                onChange={handleSelectTemplate}
              />

              <div className="flex flex-wrap items-center gap-2">
                {pyodideState === "ready" ? (
                  <button
                    type="button"
                    onClick={() => setUsePyodide((v) => !v)}
                    className={`btn-glass text-xs ${usePyodide ? "border-[var(--signal)] text-[var(--signal)]" : ""}`}
                  >
                    <Cube size={15} />
                    <span>{usePyodide ? "Đang dùng Pyodide" : "Dùng trình chạy nhẹ"}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={pyodideState === "loading"}
                    onClick={handleLoadPyodide}
                    className="btn-glass text-xs"
                  >
                    <DownloadSimple size={15} />
                    <span>{pyodideState === "loading" ? "Đang nạp Pyodide..." : "Nạp Pyodide 3.12"}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleRunPython}
                  className="btn-glass btn-glass-accent text-xs"
                >
                  <Play size={15} weight="fill" />
                  <span>Chạy code</span>
                </button>
              </div>
            </div>

            {/* Split IDE */}
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Editor + Stdin */}
              <div className="space-y-4 lg:col-span-7">
                <div className="glass-tray">
                  <div className="glass-core liquid-glass overflow-hidden">
                    <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fg)]">
                        <Code size={16} className="text-[var(--accent)]" />
                        <span>main.py</span>
                        <span className="font-mono text-[11px] text-[var(--fg-dim)]">Ctrl+Enter</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleCopy}
                          aria-label="Sao chép mã"
                          title="Sao chép mã"
                          className="btn-icon-only !h-9 !w-9 !min-h-[36px] !min-w-[36px]"
                        >
                          {copied ? <Check size={15} className="text-[var(--ok)]" /> : <Copy size={15} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectTemplate(selectedTpl)}
                          aria-label="Khôi phục mẫu"
                          title="Khôi phục mẫu"
                          className="btn-icon-only !h-9 !w-9 !min-h-[36px] !min-w-[36px]"
                        >
                          <ArrowCounterClockwise size={15} />
                        </button>
                      </div>
                    </div>
                    <textarea
                      aria-label="Trình soạn thảo mã Python"
                      spellCheck={false}
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      onKeyDown={handleEditorKeyDown}
                      rows={16}
                      className="glass-scroll w-full resize-y bg-transparent p-4 font-mono text-[13px] leading-6 text-[var(--fg)] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="liquid-glass rounded-2xl p-4">
                  <label htmlFor="py-stdin" className="mb-1.5 block text-xs font-semibold text-[var(--fg-muted)]">
                    Dữ liệu đầu vào (stdin — mỗi lần input() đọc 1 dòng)
                  </label>
                  <textarea
                    id="py-stdin"
                    rows={3}
                    value={stdin}
                    onChange={(e) => setStdin(e.target.value)}
                    placeholder="Ví dụ:&#10;Minh Anh&#10;2010"
                    className="glass-textarea font-mono text-xs"
                  />
                </div>
              </div>

              {/* Output & Turtle stage */}
              <div className="space-y-4 lg:col-span-5">
                <div className="glass-tray h-full">
                  <div className="glass-core liquid-glass flex h-full flex-col overflow-hidden">
                    <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-raised)] px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setStageTab("console")}
                          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                            stageTab === "console"
                              ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                              : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                          }`}
                        >
                          <TerminalWindow size={14} />
                          <span>Kết quả</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setStageTab("turtle")}
                          className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                            stageTab === "turtle"
                              ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                              : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                          }`}
                        >
                          <Cube size={14} />
                          <span>Sân khấu Rùa</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        {timerActive && (
                          <button
                            type="button"
                            onClick={stopTimer}
                            aria-label="Dừng hoạt ảnh"
                            className="btn-icon-only !h-8 !w-8 !min-h-[32px] !min-w-[32px]"
                          >
                            <Pause size={14} />
                          </button>
                        )}
                        {result && (
                          <span className="font-mono text-[11px] text-[var(--fg-dim)] tabular-nums">
                            {result.durationMs} ms
                          </span>
                        )}
                      </div>
                    </div>

                    {stageTab === "console" ? (
                      <div className="glass-scroll min-h-[320px] flex-1 overflow-auto p-4 font-mono text-[13px] leading-6">
                        {!result ? (
                          <p className="text-xs text-[var(--fg-dim)]">
                            Nhấn &ldquo;Chạy code&rdquo; hoặc Ctrl+Enter để xem kết quả.
                          </p>
                        ) : (
                          <>
                            {result.stdout && (
                              <pre className="whitespace-pre-wrap text-[var(--fg)]">{result.stdout}</pre>
                            )}
                            {result.error && (
                              <pre className="mt-2 whitespace-pre-wrap rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 p-3 text-xs text-[var(--danger)]">
                                {result.error}
                              </pre>
                            )}
                            {!result.stdout && !result.error && (
                              <p className="text-xs text-[var(--signal)]">
                                Chương trình đã chạy xong (không có nội dung in ra).
                                {result.turtleStrokes.length > 0 ? " Mở tab Sân khấu Rùa để xem hình vẽ." : ""}
                              </p>
                            )}
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-1 flex-col items-center justify-center p-3">
                        <canvas
                          ref={pyCanvasRef}
                          width={560}
                          height={400}
                          className="w-full rounded-xl border border-[var(--border)] bg-[#090d16]"
                        />
                        <p className="mt-2 text-[11px] text-[var(--fg-dim)]">
                          {result?.turtleStrokes.length
                            ? `${result.turtleStrokes.length} nét vẽ · Tọa độ (${Math.round(result.turtleState.x)}, ${Math.round(result.turtleState.y)})`
                            : "Chạy mẫu Rùa xoắn ốc hoặc Chữ chạy để xem đồ họa."}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Scratch 3.0 Block Builder */
          <div className="grid gap-5 pt-2 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <div className="liquid-glass rounded-2xl p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--fg-muted)]">Kho khối lệnh</span>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(SCRATCH_PRESETS).map(([key, p]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setBlocks(withIds(p.blocks))}
                        className="rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-3 py-1 text-[11px] font-semibold text-[var(--fg)] hover:border-[var(--accent)]"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setBlocks((b) => [...b, { id: uid(), type: "move", value: 90 }])}
                    className="btn-glass text-xs"
                  >
                    + Đi thẳng 90
                  </button>
                  <button
                    type="button"
                    onClick={() => setBlocks((b) => [...b, { id: uid(), type: "move", value: 60 }])}
                    className="btn-glass text-xs"
                  >
                    + Đi thẳng 60
                  </button>
                  <button
                    type="button"
                    onClick={() => setBlocks((b) => [...b, { id: uid(), type: "turn", value: 90 }])}
                    className="btn-glass text-xs"
                  >
                    + Xoay phải 90°
                  </button>
                  <button
                    type="button"
                    onClick={() => setBlocks((b) => [...b, { id: uid(), type: "turn", value: -60 }])}
                    className="btn-glass text-xs"
                  >
                    + Xoay trái 60°
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setBlocks((b) => {
                        const last = [...b].reverse().find((x) => x.type === "pen");
                        return [...b, { id: uid(), type: "pen", value: !(last && last.value) }];
                      })
                    }
                    className="btn-glass text-xs"
                  >
                    + Hạ / Nhấc bút
                  </button>
                  <div className="flex items-center gap-1.5 rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-2.5 py-1">
                    {PALETTE_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={`Đổi màu bút ${c}`}
                        onClick={() => setBlocks((b) => [...b, { id: uid(), type: "color", value: c }])}
                        className="h-6 w-6 rounded-full border border-white/30 transition-transform hover:scale-110"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Active blocks sequence */}
              <div className="liquid-glass rounded-2xl p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--fg)]">
                    Kịch bản ({blocks.length} khối)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleConvertScratchToPython}
                      className="btn-glass text-xs"
                    >
                      <Code size={14} />
                      <span>Sang Python</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setBlocks([])}
                      aria-label="Xóa tất cả khối"
                      title="Xóa tất cả khối"
                      className="btn-icon-only !h-10 !w-10 !min-h-[40px] !min-w-[40px]"
                    >
                      <Trash size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={handleRunScratch}
                      className="btn-glass btn-glass-accent text-xs"
                    >
                      {scratchRunning ? <Pause size={15} /> : <Play size={15} weight="fill" />}
                      <span>{scratchRunning ? "Dừng lại" : "Chạy khối"}</span>
                    </button>
                  </div>
                </div>

                <ul className="glass-scroll max-h-[340px] space-y-2 overflow-y-auto pr-1">
                  {blocks.length === 0 ? (
                    <li className="rounded-xl border border-dashed border-[var(--border-glass)] p-6 text-center text-xs text-[var(--fg-dim)]">
                      Chưa có khối lệnh. Chọn khối ở trên để thêm vào kịch bản.
                    </li>
                  ) : (
                    blocks.map((b, idx) => (
                      <li
                        key={b.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-raised)] px-3 py-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor:
                                b.type === "move"
                                  ? "var(--signal)"
                                  : b.type === "turn"
                                    ? "var(--accent)"
                                    : b.type === "color"
                                      ? String(b.value)
                                      : "var(--fg-muted)",
                            }}
                          />
                          <span className="text-xs font-semibold text-[var(--fg)]">{blockLabel(b)}</span>
                        </div>

                        <div className="flex items-center gap-1">
                          {(b.type === "move" || b.type === "turn") && (
                            <input
                              type="number"
                              aria-label={`Giá trị khối ${idx + 1}`}
                              value={Number(b.value)}
                              onChange={(e) => {
                                const val = Number(e.target.value) || 0;
                                setBlocks((prev) =>
                                  prev.map((x) => (x.id === b.id ? { ...x, value: val } : x)),
                                );
                              }}
                              className="glass-input !min-h-[34px] !w-16 !px-2 !py-1 text-center font-mono text-xs"
                            />
                          )}
                          <button
                            type="button"
                            disabled={idx === 0}
                            aria-label="Đưa khối lên"
                            onClick={() =>
                              setBlocks((prev) => {
                                const next = [...prev];
                                [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                return next;
                              })
                            }
                            className="btn-icon-only !h-8 !w-8 !min-h-[32px] !min-w-[32px] disabled:opacity-35"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            disabled={idx === blocks.length - 1}
                            aria-label="Đưa khối xuống"
                            onClick={() =>
                              setBlocks((prev) => {
                                const next = [...prev];
                                [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                                return next;
                              })
                            }
                            className="btn-icon-only !h-8 !w-8 !min-h-[32px] !min-w-[32px] disabled:opacity-35"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            aria-label="Xóa khối"
                            onClick={() => setBlocks((prev) => prev.filter((x) => x.id !== b.id))}
                            className="btn-icon-only !h-8 !w-8 !min-h-[32px] !min-w-[32px]"
                          >
                            <Trash size={13} />
                          </button>
                        </div>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="glass-tray h-full">
                <div className="glass-core liquid-glass flex h-full flex-col justify-between p-4">
                  <canvas
                    ref={scratchCanvasRef}
                    width={640}
                    height={400}
                    className="w-full rounded-xl border border-[var(--border)] bg-[#090d16]"
                  />
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center">
                      <div className="font-mono text-lg font-bold text-[var(--accent)] tabular-nums">
                        {scratchMeters.distance} px
                      </div>
                      <div className="text-[11px] text-[var(--fg-muted)]">Quãng đường</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center">
                      <div className="font-mono text-lg font-bold text-[var(--fg)] tabular-nums">
                        {blocks.length}
                      </div>
                      <div className="text-[11px] text-[var(--fg-muted)]">Số khối</div>
                    </div>
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center">
                      <div className="font-mono text-lg font-bold text-[var(--signal)] tabular-nums">
                        {scratchMeters.drawn}
                      </div>
                      <div className="text-[11px] text-[var(--fg-muted)]">Nét đã vẽ</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </LiquidTabs>

      {/* Saved projects */}
      {savedProjects.length > 0 && (
        <section className="mt-8 liquid-glass rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
            <FolderOpen size={15} className="text-[var(--accent)]" />
            <span>Dự án đã lưu trên máy ({savedProjects.length})</span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {savedProjects.map((proj) => (
              <button
                key={proj.id}
                type="button"
                onClick={() => handleLoadProject(proj)}
                className="flex items-center justify-between rounded-xl border border-[var(--border-glass)] bg-[var(--surface)] px-3.5 py-2.5 text-left transition-colors hover:border-[var(--accent)]"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[var(--fg)]">{proj.name}</div>
                  <div className="mt-0.5 text-[11px] text-[var(--fg-dim)]">
                    {proj.mode === "python" ? "Python 3" : "Scratch"} · {proj.updatedAt}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export default CodeLabPage;
