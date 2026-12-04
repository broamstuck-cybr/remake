import { useMemo, useState } from "react";
import { ArrowLeft } from "@phosphor-icons/react";
import { motion } from "motion/react";

/**
 * LucianLabs Data Visualization Kit (MIT License, adapted for TeenSchools)
 * Ports #151 (ContributionHeatmap), #152 (TreemapDrilldown),
 * #154 (RiasecRadarChart), #163 (BulletTargetBar), #165 (ForecastBandChart).
 */

/* --------------------------------------------------------------------------
 * 1. ContributionHeatmap (#151) — 84-day weekly activity heatmap + slider
 * -------------------------------------------------------------------------- */
export interface ContributionHeatmapProps {
  counts?: number[];
  title?: string;
  unit?: string;
}

export function ContributionHeatmap({
  counts,
  title = "Tần suất học tập 12 tuần",
  unit = "hoạt động",
}: ContributionHeatmapProps) {
  const data = useMemo(
    () =>
      counts && counts.length > 0
        ? counts.slice(0, 84)
        : Array.from({ length: 84 }, (_, i) => ((i * 7 + (i % 5)) % 5)),
    [counts],
  );
  const [selected, setSelected] = useState(data.length - 1);
  const maxVal = Math.max(1, ...data);

  return (
    <section aria-label={title} className="liquid-glass rounded-3xl p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-[var(--fg)]">{title}</h3>
        <span className="font-mono text-xs text-[var(--signal)] tabular-nums">
          Ngày {selected + 1}: {data[selected] ?? 0} {unit}
        </span>
      </div>

      <div className="mt-4 grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto pb-1">
        {data.map((v, i) => {
          const intensity = Math.round((v / maxVal) * 100);
          const isChosen = i === selected;
          return (
            <button
              key={i}
              type="button"
              onClick={() => setSelected(i)}
              aria-label={`Ngày ${i + 1}: ${v} ${unit}`}
              className={`h-4 w-4 min-w-[16px] rounded-[4px] transition-transform ${
                isChosen ? "ring-2 ring-[var(--fg)] -translate-y-0.5" : ""
              }`}
              style={{
                background:
                  v === 0
                    ? "var(--surface-raised)"
                    : `color-mix(in oklch, var(--signal) ${Math.max(24, intensity)}%, var(--surface))`,
              }}
            />
          );
        })}
      </div>

      <input
        type="range"
        min={0}
        max={Math.max(0, data.length - 1)}
        value={selected}
        onChange={(e) => setSelected(Number(e.target.value))}
        aria-label="Chọn ngày trên biểu đồ tần suất"
        className="glass-range mt-3"
      />
    </section>
  );
}

/* --------------------------------------------------------------------------
 * 2. RiasecRadarChart (#154) — 6-axis Holland RIASEC polygon SVG radar
 * -------------------------------------------------------------------------- */
export type RiasecTraitCode = "R" | "I" | "A" | "S" | "E" | "C";

export interface RiasecRadarChartProps {
  scores: Record<RiasecTraitCode, number>;
  compareScores?: Partial<Record<RiasecTraitCode, number>>;
  maxValue?: number;
  primaryLabel?: string;
  compareLabel?: string;
}

const RIASEC_ORDER: { code: RiasecTraitCode; name: string }[] = [
  { code: "R", name: "R · Kỹ thuật" },
  { code: "I", name: "I · Nghiên cứu" },
  { code: "A", name: "A · Nghệ thuật" },
  { code: "S", name: "S · Xã hội" },
  { code: "E", name: "E · Quản lý" },
  { code: "C", name: "C · Nghiệp vụ" },
];

export function RiasecRadarChart({
  scores,
  compareScores,
  maxValue = 50,
  primaryLabel = "Hồ sơ của bạn",
  compareLabel = "Ngưỡng mục tiêu",
}: RiasecRadarChartProps) {
  const [focusLayer, setFocusLayer] = useState<"primary" | "compare">("primary");
  const cx = 160;
  const cy = 126;
  const rMax = 88;
  const angles = RIASEC_ORDER.map((_, i) => -Math.PI / 2 + (i * Math.PI * 2) / 6);

  const toPoints = (vals: number[]) =>
    angles
      .map((a, i) => {
        const ratio = Math.max(0.08, Math.min(1, vals[i] / Math.max(1, maxValue)));
        return `${(cx + Math.cos(a) * rMax * ratio).toFixed(1)},${(cy + Math.sin(a) * rMax * ratio).toFixed(1)}`;
      })
      .join(" ");

  const primaryVals = RIASEC_ORDER.map((t) => scores[t.code] ?? 0);
  const compareVals = compareScores
    ? RIASEC_ORDER.map((t) => compareScores[t.code] ?? 0)
    : null;

  const topTrait = RIASEC_ORDER.reduce((best, cur) =>
    (scores[cur.code] ?? 0) > (scores[best.code] ?? 0) ? cur : best,
  );

  return (
    <section aria-label="Biểu đồ Radar RIASEC 6 trục" className="liquid-glass rounded-3xl p-5">
      <svg viewBox="0 0 320 256" className="mx-auto block w-full max-w-[360px]" role="img" aria-label="Biểu đồ 6 trục RIASEC">
        {/* Concentric hexagonal grid rings */}
        {[0.25, 0.5, 0.75, 1].map((ring) => (
          <polygon
            key={ring}
            points={toPoints(Array(6).fill(maxValue * ring))}
            fill="none"
            stroke="var(--border-glass)"
            strokeWidth="1"
          />
        ))}

        {/* Axis spokes */}
        {angles.map((a, i) => (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={(cx + Math.cos(a) * rMax).toFixed(1)}
            y2={(cy + Math.sin(a) * rMax).toFixed(1)}
            stroke="var(--border)"
            strokeWidth="1"
          />
        ))}

        {/* Optional comparison polygon */}
        {compareVals && (
          <motion.polygon
            points={toPoints(compareVals)}
            fill="var(--signal-soft)"
            stroke="var(--signal)"
            strokeWidth={focusLayer === "compare" ? 2.4 : 1.5}
            initial={false}
            animate={{ opacity: focusLayer === "compare" ? 0.92 : 0.4 }}
            transition={{ duration: 0.3 }}
          />
        )}

        {/* Primary user polygon */}
        <motion.polygon
          points={toPoints(primaryVals)}
          fill="var(--accent-soft)"
          stroke="var(--accent)"
          strokeWidth={focusLayer === "primary" ? 2.6 : 1.6}
          initial={false}
          animate={{ opacity: focusLayer === "primary" ? 0.96 : 0.45 }}
          transition={{ duration: 0.3 }}
        />

        {/* Vertex dots */}
        {angles.map((a, i) => {
          const ratio = Math.max(0.08, Math.min(1, primaryVals[i] / Math.max(1, maxValue)));
          const px = cx + Math.cos(a) * rMax * ratio;
          const py = cy + Math.sin(a) * rMax * ratio;
          return <circle key={i} cx={px} cy={py} r="3.5" fill="var(--accent)" />;
        })}

        {/* Labels */}
        {RIASEC_ORDER.map((item, i) => {
          const a = angles[i];
          const lx = cx + Math.cos(a) * (rMax + 22);
          const ly = cy + Math.sin(a) * (rMax + 18);
          const anchor =
            Math.abs(Math.cos(a)) < 0.2 ? "middle" : Math.cos(a) > 0 ? "start" : "end";
          return (
            <text
              key={item.code}
              x={lx}
              y={ly + 3}
              textAnchor={anchor}
              className="fill-[var(--fg-muted)] font-mono text-[10px] font-semibold"
            >
              {item.code} ({scores[item.code] ?? 0})
            </text>
          );
        })}
      </svg>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFocusLayer("primary")}
            aria-pressed={focusLayer === "primary"}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ${
              focusLayer === "primary"
                ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                : "text-[var(--fg-muted)]"
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
            {primaryLabel}
          </button>
          {compareVals && (
            <button
              type="button"
              onClick={() => setFocusLayer("compare")}
              aria-pressed={focusLayer === "compare"}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold ${
                focusLayer === "compare"
                  ? "bg-[var(--signal-soft)] text-[var(--signal)]"
                  : "text-[var(--fg-muted)]"
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-[var(--signal)]" />
              {compareLabel}
            </button>
          )}
        </div>
        <span className="font-mono font-semibold text-[var(--fg)]">
          Nổi trội: {topTrait.name}
        </span>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------------
 * 3. BulletTargetBar (#163) — Actual vs Target Cutoff Bullet Chart
 * -------------------------------------------------------------------------- */
export interface BulletTargetBarProps {
  label: string;
  actual: number;
  target: number;
  max?: number;
  unit?: string;
  statusLabel?: string;
}

export function BulletTargetBar({
  label,
  actual,
  target,
  max = 30,
  unit = "đ",
  statusLabel,
}: BulletTargetBarProps) {
  const safeMax = Math.max(1, max);
  const actualPct = Math.max(0, Math.min(100, (actual / safeMax) * 100));
  const targetPct = Math.max(0, Math.min(100, (target / safeMax) * 100));
  const diff = actual - target;
  const ok = diff >= 0;

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-bold text-[var(--fg)]">{label}</span>
        <div className="flex items-center gap-2 font-mono tabular-nums">
          <span className={ok ? "text-[var(--ok)]" : "text-[var(--warn)]"}>
            {diff >= 0 ? "+" : ""}
            {diff.toFixed(2)}
            {unit}
          </span>
          {statusLabel && (
            <span className="rounded-full border border-[var(--border-glass)] bg-[var(--surface-raised)] px-2 py-0.5 text-[10px] font-semibold text-[var(--fg-muted)]">
              {statusLabel}
            </span>
          )}
        </div>
      </div>

      {/* Qualitative background bands + Actual bar + Target needle */}
      <div className="relative mt-3 h-7 overflow-visible rounded-lg bg-[var(--surface-raised)]">
        <div
          aria-hidden="true"
          className="absolute inset-0 flex overflow-hidden rounded-lg opacity-45"
        >
          <div className="h-full w-1/2 bg-[var(--border)]" />
          <div className="h-full w-1/4 bg-[var(--signal-soft)]" />
          <div className="h-full w-1/4 bg-[var(--accent-soft)]" />
        </div>

        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${actualPct}%` }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="absolute top-2 bottom-2 left-0 rounded-r-md bg-[var(--fg)]"
        />

        <div
          title={`Ngưỡng chuẩn: ${target}${unit}`}
          className="absolute -top-1 -bottom-1 w-0.5 bg-[var(--accent)]"
          style={{ left: `${targetPct}%` }}
        >
          <span className="absolute -top-4 left-1/2 -translate-x-1/2 font-mono text-[9px] font-bold text-[var(--accent)] tabular-nums">
            {target}
          </span>
        </div>
      </div>

      <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[var(--fg-dim)] tabular-nums">
        <span>0</span>
        <span>
          Điểm bạn: {actual.toFixed(2)}
          {unit}
        </span>
        <span>{safeMax}</span>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * 4. TreemapDrilldown (#152) — Proportional grid with drill-down
 * -------------------------------------------------------------------------- */
export interface TreemapNode {
  id: string;
  label: string;
  value: number;
  sub?: string;
  children?: TreemapNode[];
}

export function TreemapDrilldown({
  items,
  title = "Phân bổ trọng số chuyên đề",
  onSelect,
}: {
  items: TreemapNode[];
  title?: string;
  onSelect?: (id: string) => void;
}) {
  const [drill, setDrill] = useState<TreemapNode | null>(null);
  const shown: TreemapNode[] = drill?.children ?? items;

  return (
    <section aria-label={title} className="liquid-glass rounded-3xl p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {drill && (
            <button
              type="button"
              onClick={() => setDrill(null)}
              aria-label="Quay lại tổng quan"
              className="btn-icon-only !h-8 !w-8 !min-h-[32px] !min-w-[32px]"
            >
              <ArrowLeft size={14} />
            </button>
          )}
          <span className="text-xs font-bold text-[var(--fg)]">
            {drill ? `${title} / ${drill.label}` : title}
          </span>
        </div>
        <span className="font-mono text-[11px] text-[var(--fg-muted)] tabular-nums">
          {shown.length} mục
        </span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {shown.map((node, idx) => {
          const isLead = idx === 0 && !drill && shown.length >= 3;
          return (
            <motion.button
              key={node.id}
              type="button"
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                if ("children" in node && node.children && node.children.length > 0) {
                  setDrill(node);
                } else {
                  onSelect?.(node.id);
                }
              }}
              className={`flex min-h-[86px] flex-col justify-end rounded-2xl border border-[var(--border-glass)] p-3.5 text-left transition-colors ${
                isLead ? "sm:row-span-2 bg-[var(--accent-soft)]" : "bg-[var(--surface-raised)]"
              } hover:border-[var(--accent)]`}
            >
              <span className="font-mono text-lg font-bold text-[var(--accent)] tabular-nums">
                {node.value}
              </span>
              <span className="mt-0.5 text-xs font-bold text-[var(--fg)]">{node.label}</span>
              {node.sub && <span className="mt-0.5 text-[11px] text-[var(--fg-muted)]">{node.sub}</span>}
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}

/* --------------------------------------------------------------------------
 * 5. ForecastBandChart (#165) — Trajectory line + 80%/95% confidence band
 * -------------------------------------------------------------------------- */
export interface ForecastPoint {
  label: string;
  value: number;
  isProjected?: boolean;
}

export function ForecastBandChart({
  points,
  title = "Dải tin cậy dự phóng điểm",
  unit = "đ",
}: {
  points: ForecastPoint[];
  title?: string;
  unit?: string;
}) {
  const [confidence, setConfidence] = useState<80 | 95>(80);
  const margin = confidence === 80 ? 1.2 : 2.2;

  const minV = Math.min(...points.map((p) => p.value - margin), 10);
  const maxV = Math.max(...points.map((p) => p.value + margin), 30);
  const span = Math.max(1, maxV - minV);

  const w = 320;
  const h = 160;
  const padX = 16;
  const padY = 18;
  const usableW = w - padX * 2;
  const usableH = h - padY * 2;

  const toX = (i: number) =>
    padX + (i / Math.max(1, points.length - 1)) * usableW;
  const toY = (v: number) =>
    padY + (1 - (v - minV) / span) * usableH;

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${toX(i).toFixed(1)} ${toY(p.value).toFixed(1)}`)
    .join(" ");

  const projectedIndices = points
    .map((p, i) => ({ p, i }))
    .filter(({ p, i }) => p.isProjected || i === points.length - 1 || i >= Math.floor(points.length / 2));

  const bandPoints = [
    ...projectedIndices.map(({ p, i }, idx) => {
      const m = margin * (idx / Math.max(1, projectedIndices.length - 1));
      return `${toX(i).toFixed(1)},${toY(p.value + m).toFixed(1)}`;
    }),
    ...projectedIndices
      .slice()
      .reverse()
      .map(({ p, i }, rIdx) => {
        const idx = projectedIndices.length - 1 - rIdx;
        const m = margin * (idx / Math.max(1, projectedIndices.length - 1));
        return `${toX(i).toFixed(1)},${toY(p.value - m).toFixed(1)}`;
      }),
  ].join(" ");

  const latest = points[points.length - 1]?.value ?? 0;

  return (
    <section aria-label={title} className="liquid-glass rounded-3xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-[var(--fg)]">{title}</h3>
        <div className="inline-flex gap-1 rounded-full border border-[var(--border-glass)] bg-[var(--surface)] p-1">
          {([80, 95] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              aria-pressed={confidence === lvl}
              onClick={() => setConfidence(lvl)}
              className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                confidence === lvl
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "text-[var(--fg-muted)]"
              }`}
            >
              {lvl}%
            </button>
          ))}
        </div>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="mt-3 w-full" aria-hidden="true">
        <line x1={padX} y1={h - padY} x2={w - padX} y2={h - padY} stroke="var(--border)" />
        {bandPoints && (
          <motion.polygon
            points={bandPoints}
            fill="var(--accent-soft)"
            stroke="var(--accent)"
            strokeWidth="0.8"
            initial={false}
            transition={{ duration: 0.35 }}
          />
        )}
        <path
          d={linePath}
          fill="none"
          stroke="var(--fg)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((p, i) => (
          <g key={p.label}>
            <circle cx={toX(i)} cy={toY(p.value)} r="3.5" fill="var(--accent)" />
            <text
              x={toX(i)}
              y={h - 4}
              textAnchor="middle"
              className="fill-[var(--fg-dim)] font-mono text-[9px]"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>

      <div className="mt-2 flex items-center justify-between font-mono text-xs text-[var(--fg-muted)] tabular-nums">
        <span>Mục tiêu dự phóng: {latest.toFixed(2)}{unit}</span>
        <span className="text-[var(--accent)]">
          Biên {confidence}%: {(latest - margin).toFixed(1)} – {(latest + margin).toFixed(1)}{unit}
        </span>
      </div>
    </section>
  );
}
