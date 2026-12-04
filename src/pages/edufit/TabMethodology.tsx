import { useState } from "react";
import {
  BookOpenText,
  Check,
  Copy,
  Function as FunctionIcon,
  ShieldCheck,
} from "@phosphor-icons/react";
import type { MethodologyDataset } from "./edufitTypes";
import { ReaderCard } from "../../components/pinui";

export interface TabMethodologyProps {
  data: MethodologyDataset;
}

const FORMULA_WEIGHTS = [
  {
    id: "academic",
    label: "Học thuật",
    weight: 40,
    formulaNote: "clamp(Điểm dự kiến / Điểm chuẩn, 0, 1)",
    barClass: "bg-[var(--accent)]",
    textClass: "text-[var(--accent)]",
  },
  {
    id: "riasec",
    label: "Tương khớp RIASEC",
    weight: 35,
    formulaNote: "Đối chiếu mã 3 chữ cái Holland R-I-A-S-E-C",
    barClass: "bg-[var(--signal)]",
    textClass: "text-[var(--signal)]",
  },
  {
    id: "digital",
    label: "Năng lực số",
    weight: 25,
    formulaNote: "Tự đánh giá kỹ năng công cụ số (thang 0–10)",
    barClass: "bg-[var(--ok)]",
    textClass: "text-[var(--ok)]",
  },
] as const;

export function TabMethodology({ data }: TabMethodologyProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyReferences = async () => {
    try {
      await navigator.clipboard.writeText(data.references.join("\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard denial
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Overview & Formula */}
      <ReaderCard title={data.title} badge="Khoa học sư phạm" meta="Holland RIASEC · O*NET 29.0 · TT 74/2026">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-sm leading-relaxed text-[var(--fg-muted)]">
              {data.mission}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
              <FunctionIcon size={16} />
              <span>Công thức lõi</span>
            </div>
            <p className="mt-1 font-mono text-xs font-bold text-[var(--fg)] sm:text-sm">
              {data.formula}
            </p>
          </div>
        </div>

        {/* 3 Weighted Bars (40 / 35 / 25) */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {FORMULA_WEIGHTS.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[var(--fg)]">
                  {item.label}
                </span>
                <span
                  className={`font-mono text-base font-bold tabular-nums ${item.textClass}`}
                >
                  {item.weight}%
                </span>
              </div>
              <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-raised)]">
                <div
                  className={`h-full rounded-full ${item.barClass}`}
                  style={{ width: `${item.weight}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-[var(--fg-muted)]">
                {item.formulaNote}
              </p>
            </div>
          ))}
        </div>
      </ReaderCard>

      {/* 3 Empirical Metrics */}
      <section
        aria-label="Chỉ số kiểm định thực nghiệm"
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        {data.metrics.map((m) => (
          <div
            key={m.label}
            className="glass-tray"
          >
            <div className="glass-core flex h-full flex-col justify-between p-5">
              <span className="text-xs font-medium text-[var(--fg-muted)]">
                {m.label}
              </span>
              <span className="mt-2 font-mono text-2xl font-bold text-[var(--accent)] tabular-nums">
                {m.value}
              </span>
            </div>
          </div>
        ))}
      </section>

      {/* 4 Scientific Pillars */}
      <section
        aria-label="4 trụ cột khoa học"
        className="liquid-glass rounded-[var(--radius-lg)] p-6"
      >
        <h3 className="mb-4 text-base font-bold text-[var(--fg)]">
          4 trụ cột phương pháp
        </h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.pillars.map((p, idx) => (
            <div
              key={p.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="mb-1.5 flex items-center gap-2">
                <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--accent)]">
                  0{idx + 1}
                </span>
                <h4 className="text-sm font-bold text-[var(--fg)]">{p.title}</h4>
              </div>
              <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
                {p.summary}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Responsible AI & APA References */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section
          aria-label="Nguyên tắc AI có trách nhiệm"
          className="liquid-glass rounded-[var(--radius-lg)] p-6 lg:col-span-5"
        >
          <div className="mb-4 flex items-center gap-2">
            <ShieldCheck size={18} className="text-[var(--ok)]" />
            <h3 className="text-base font-bold text-[var(--fg)]">
              Trách nhiệm AI & Quyền riêng tư
            </h3>
          </div>
          <ul className="flex flex-col gap-3">
            {data.responsibleAi.map((rule) => (
              <li
                key={rule}
                className="flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs leading-relaxed text-[var(--fg-muted)]"
              >
                <ShieldCheck
                  size={16}
                  className="mt-0.5 shrink-0 text-[var(--ok)]"
                />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </section>

        <section
          aria-label="Tài liệu tham khảo chuẩn APA"
          className="liquid-glass rounded-[var(--radius-lg)] p-6 lg:col-span-7"
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpenText size={18} className="text-[var(--signal)]" />
              <h3 className="text-base font-bold text-[var(--fg)]">
                Tài liệu tham khảo (APA)
              </h3>
            </div>
            <button
              type="button"
              onClick={handleCopyReferences}
              aria-label="Sao chép tài liệu tham khảo"
              title="Sao chép tài liệu tham khảo"
              className="btn-icon-only"
            >
              {copied ? <Check size={18} className="text-[var(--ok)]" /> : <Copy size={18} />}
            </button>
          </div>
          <ol className="flex flex-col gap-2.5">
            {data.references.map((ref, idx) => (
              <li
                key={ref}
                className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--fg-muted)]"
              >
                <span className="shrink-0 font-mono font-bold text-[var(--fg-dim)]">
                  [{idx + 1}]
                </span>
                <span>{ref}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
