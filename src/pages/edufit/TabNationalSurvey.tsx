import { useMemo, useState } from "react";
import {
  ArrowCounterClockwise,
  CaretDown,
  CaretLeft,
  CaretRight,
  Compass,
  MagicWand,
  SlidersHorizontal,
} from "@phosphor-icons/react";
import { Chips } from "../../components/pinui";
import {
  ForecastBandChart,
  RiasecRadarChart,
  type ForecastPoint,
} from "../../components/sok";
import {
  EXAM_COMBOS,
  LIKERT_OPTIONS,
  TRAIT_ORDER,
  computeNationalRankings,
  computeRiasecProfile,
  createDemoAnswers,
  decodeHtmlEntities,
  formatQuestionDescription,
} from "./edufitEngine";
import type {
  ExamCombo,
  RiasecDataset,
  SchoolItem,
  TraitCode,
} from "./edufitTypes";

export interface TabNationalSurveyProps {
  riasecData: RiasecDataset;
  schools: SchoolItem[];
  answers: Record<string, number>;
  expectedScore: number;
  combo: ExamCombo;
  digitalSkill: number;
  onAnswerChange: (questionId: string, value: number) => void;
  onSetAllAnswers: (next: Record<string, number>) => void;
  onResetAnswers: () => void;
  onScoreChange: (score: number) => void;
  onComboChange: (combo: ExamCombo) => void;
  onDigitalSkillChange: (val: number) => void;
}

export function TabNationalSurvey({
  riasecData,
  schools,
  answers,
  expectedScore,
  combo,
  digitalSkill,
  onAnswerChange,
  onSetAllAnswers,
  onResetAnswers,
  onScoreChange,
  onComboChange,
  onDigitalSkillChange,
}: TabNationalSurveyProps) {
  const [activeTrait, setActiveTrait] = useState<TraitCode>("R");
  const [expandedGroup, setExpandedGroup] = useState<string | null>(null);
  const [showAll24Groups, setShowAll24Groups] = useState(false);

  const profile = useMemo(
    () => computeRiasecProfile(riasecData, answers),
    [riasecData, answers],
  );

  const rankings = useMemo(
    () =>
      computeNationalRankings(
        schools,
        riasecData.fieldGroups,
        profile,
        expectedScore,
        combo,
        digitalSkill,
      ),
    [schools, riasecData.fieldGroups, profile, expectedScore, combo, digitalSkill],
  );

  const traitQuestions = useMemo(() => {
    return riasecData.questions
      .map((q, idx) => ({ q, globalIdx: idx }))
      .filter((item) => item.q.trait === activeTrait);
  }, [riasecData.questions, activeTrait]);

  const activeTraitMeta = riasecData.traits.find((t) => t.code === activeTrait);
  const topMajor = rankings.majors[0];
  const currentTraitIdx = TRAIT_ORDER.indexOf(activeTrait);

  const compareMajorScores = useMemo(() => {
    if (!topMajor || profile.answeredCount === 0) return undefined;
    const map: Partial<Record<TraitCode, number>> = {
      R: 20,
      I: 20,
      A: 20,
      S: 20,
      E: 20,
      C: 20,
    };
    const weights = [95, 75, 55];
    topMajor.riasec
      .toUpperCase()
      .slice(0, 3)
      .split("")
      .forEach((c, idx) => {
        if (c in map) map[c as TraitCode] = weights[idx] ?? 40;
      });
    return map;
  }, [topMajor, profile.answeredCount]);

  const forecastPoints: ForecastPoint[] = useMemo(() => {
    if (!topMajor) return [];
    return [
      { label: "Chuẩn min", value: topMajor.minCutoff },
      { label: "Chuẩn TB", value: topMajor.avgCutoff },
      { label: "Chuẩn max", value: topMajor.maxCutoff },
      { label: "Dự kiến", value: expectedScore, isProjected: true },
    ];
  }, [topMajor, expectedScore]);

  const traitChips = useMemo(
    () =>
      TRAIT_ORDER.map((code) => ({
        id: code,
        label: `${code} (${profile.traitCounts[code]}/10)`,
      })),
    [profile.traitCounts],
  );

  const visibleFieldGroups = showAll24Groups
    ? rankings.fieldGroupMatches
    : rankings.fieldGroupMatches.slice(0, 8);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: 60-item survey + score/combo/digital inputs */}
      <div className="flex flex-col gap-5 lg:col-span-7">
        {/* Academic & Digital Skill inputs */}
        <section
          aria-label="Thông số đầu vào"
          className="liquid-glass rounded-[var(--radius-lg)] p-5"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <SlidersHorizontal size={18} className="text-[var(--accent)]" />
              <h2 className="text-base font-bold text-[var(--fg)]">
                Thông số dự phóng
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSetAllAnswers(createDemoAnswers(riasecData.questions))}
                className="btn-glass-accent btn-glass min-h-[44px] px-4 py-2 text-xs"
              >
                <MagicWand size={16} />
                <span>Điền thử</span>
              </button>
              <button
                type="button"
                onClick={onResetAnswers}
                aria-label="Làm lại khảo sát"
                title="Làm lại khảo sát"
                className="btn-icon-only"
              >
                <ArrowCounterClockwise size={18} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {/* Expected Score Slider */}
            <div className="flex flex-col gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="edufit-score" className="font-semibold text-[var(--fg)]">
                  Điểm dự kiến
                </label>
                <span className="font-mono font-bold text-[var(--accent)] tabular-nums">
                  {expectedScore.toFixed(2)} / 30
                </span>
              </div>
              <input
                id="edufit-score"
                type="range"
                min={0}
                max={30}
                step={0.05}
                value={expectedScore}
                onChange={(e) => onScoreChange(parseFloat(e.target.value))}
                className="glass-range my-1.5"
              />
              <span className="text-[11px] text-[var(--fg-dim)]">
                Thang 30 điểm xét tuyển
              </span>
            </div>

            {/* Exam Combo Select */}
            <div className="flex flex-col gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
              <label htmlFor="edufit-combo" className="text-xs font-semibold text-[var(--fg)]">
                Tổ hợp xét tuyển
              </label>
              <select
                id="edufit-combo"
                value={combo}
                onChange={(e) => onComboChange(e.target.value as ExamCombo)}
                className="glass-select text-xs font-semibold"
              >
                {EXAM_COMBOS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label} — {c.subjects}
                  </option>
                ))}
              </select>
            </div>

            {/* Digital Competency Slider */}
            <div className="flex flex-col gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="edufit-digital" className="font-semibold text-[var(--fg)]">
                  Năng lực số
                </label>
                <span className="font-mono font-bold text-[var(--signal)] tabular-nums">
                  {digitalSkill.toFixed(1)} / 10
                </span>
              </div>
              <input
                id="edufit-digital"
                type="range"
                min={0}
                max={10}
                step={0.5}
                value={digitalSkill}
                onChange={(e) => onDigitalSkillChange(parseFloat(e.target.value))}
                className="glass-range my-1.5"
              />
              <span className="text-[11px] text-[var(--fg-dim)]">
                Tự đánh giá công cụ số
              </span>
            </div>
          </div>
        </section>

        {/* 60-item RIASEC survey */}
        <section
          aria-label="Khảo sát 60 câu RIASEC"
          className="glass-tray"
        >
          <div className="glass-core p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--fg)]">
                  Khảo sát thiên hướng 60 câu
                </h2>
                <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                  Mỗi nhóm 10 tiêu chí, đánh giá từ 1 (Rất không thích) đến 5 (Rất thích).
                </p>
              </div>
              <span className="rounded-full border border-[var(--border-glass)] bg-[var(--surface-raised)] px-3 py-1 font-mono text-xs font-semibold text-[var(--accent)] tabular-nums">
                {profile.answeredCount} / {profile.totalQuestions} câu
              </span>
            </div>

            {/* Overall progress bar */}
            <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
                style={{
                  width: `${(profile.answeredCount / profile.totalQuestions) * 100}%`,
                }}
              />
            </div>

            {/* 6 Trait Sub-tabs */}
            <div className="mb-4">
              <Chips
                items={traitChips}
                value={activeTrait}
                onChange={(id) => setActiveTrait(id as TraitCode)}
                ariaLabel="Chọn nhóm thiên hướng RIASEC"
              />
            </div>

            {activeTraitMeta && (
              <div className="mb-4 rounded-xl border border-[var(--border-glass)] bg-[var(--surface)] px-3.5 py-2.5 text-xs">
                <span className="font-bold text-[var(--accent)]">
                  {activeTraitMeta.name}:
                </span>{" "}
                <span className="text-[var(--fg-muted)]">{activeTraitMeta.summary}</span>
              </div>
            )}

            {/* Questions List (10 items for active trait) */}
            <div className="flex flex-col gap-3">
              {traitQuestions.map(({ q, globalIdx }) => {
                const selected = answers[q.id];
                const desc = formatQuestionDescription(q, globalIdx);
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--border-glass)]"
                  >
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div>
                        <div className="mb-1 flex items-center gap-2">
                          <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--accent)]">
                            Câu {globalIdx + 1}
                          </span>
                          <h3 className="text-sm font-semibold text-[var(--fg)]">
                            {q.tag}
                          </h3>
                        </div>
                        <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
                          {desc}
                        </p>
                      </div>
                    </div>

                    <div
                      role="group"
                      aria-label={`Mức độ yêu thích cho câu ${globalIdx + 1}`}
                      className="grid grid-cols-5 gap-2"
                    >
                      {LIKERT_OPTIONS.map((opt) => {
                        const isPicked = selected === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={isPicked}
                            title={opt.label}
                            onClick={() => onAnswerChange(q.id, opt.value)}
                            className={`flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-1 py-1.5 text-xs transition-colors ${
                              isPicked
                                ? "border-[var(--accent)] bg-[var(--accent)] font-bold text-[var(--accent-ink)]"
                                : "border-[var(--border-glass)] bg-[var(--surface-raised)] text-[var(--fg-muted)] hover:border-[var(--accent)] hover:text-[var(--fg)]"
                            }`}
                          >
                            <span className="font-mono text-sm leading-none">
                              {opt.value}
                            </span>
                            <span className="mt-1 hidden text-[10px] leading-tight sm:block">
                              {opt.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Trait step navigation */}
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-4">
              <button
                type="button"
                disabled={currentTraitIdx === 0}
                onClick={() =>
                  setActiveTrait(TRAIT_ORDER[Math.max(0, currentTraitIdx - 1)])
                }
                className="btn-glass min-h-[44px] px-4 text-xs disabled:opacity-40"
              >
                <CaretLeft size={16} />
                <span>Nhóm trước</span>
              </button>
              <span className="font-mono text-xs text-[var(--fg-dim)]">
                Nhóm {currentTraitIdx + 1} / 6
              </span>
              <button
                type="button"
                disabled={currentTraitIdx === TRAIT_ORDER.length - 1}
                onClick={() =>
                  setActiveTrait(
                    TRAIT_ORDER[Math.min(TRAIT_ORDER.length - 1, currentTraitIdx + 1)],
                  )
                }
                className="btn-glass min-h-[44px] px-4 text-xs disabled:opacity-40"
              >
                <span>Nhóm tiếp</span>
                <CaretRight size={16} />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Right: Live Results */}
      <div className="flex flex-col gap-5 lg:col-span-5">
        {/* Holland Code & Radar */}
        <section
          aria-label="Hồ sơ Holland RIASEC"
          className="liquid-glass rounded-[var(--radius-lg)] p-5"
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Compass size={18} className="text-[var(--accent)]" />
              <h2 className="text-base font-bold text-[var(--fg)]">
                Mã Holland của bạn
              </h2>
            </div>
            <div className="rounded-xl border border-[var(--accent)] bg-[var(--accent-soft)] px-3.5 py-1.5 font-mono text-lg font-bold tracking-widest text-[var(--accent)]">
              {profile.hollandCode}
            </div>
          </div>

          {profile.answeredCount === 0 && (
            <p className="mb-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--fg-muted)]">
              Chọn câu trả lời hoặc bấm <strong>Điền thử</strong> để xem biểu đồ RIASEC và gợi ý ngành.
            </p>
          )}

          <RiasecRadarChart
            scores={profile.traitPercent}
            compareScores={compareMajorScores}
            maxValue={100}
            primaryLabel="Hồ sơ của bạn (%)"
            compareLabel={topMajor ? `Chuẩn ${topMajor.name}` : undefined}
          />
        </section>

        {/* Confidence Band Chart */}
        {topMajor && forecastPoints.length > 0 && (
          <ForecastBandChart
            points={forecastPoints}
            title={`Dải tin cậy: ${topMajor.name} (${topMajor.probability.toFixed(1)}%)`}
            unit="đ"
          />
        )}

        {/* Top Matching Majors with 3-component Fit-Score breakdown */}
        <section
          aria-label="Ngành phù hợp nhất"
          className="liquid-glass rounded-[var(--radius-lg)] p-5"
        >
          <h2 className="text-base font-bold text-[var(--fg)]">
            Top ngành phù hợp ({combo})
          </h2>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            Fit-Score = 0.40 × Học thuật + 0.35 × RIASEC + 0.25 × Năng lực số.
            Học thuật = clamp(Điểm / Điểm chuẩn).
          </p>

          <div className="mt-4 flex flex-col gap-3">
            {rankings.majors.slice(0, 6).map((m, i) => {
              const zoneLabel =
                m.zone === "safe"
                  ? "An toàn"
                  : m.zone === "target"
                    ? "Mục tiêu"
                    : "Thách thức";
              const zoneColor =
                m.zone === "safe"
                  ? "text-[var(--ok)] border-[var(--ok)]/40 bg-[var(--ok)]/10"
                  : m.zone === "target"
                    ? "text-[var(--accent)] border-[var(--accent)]/40 bg-[var(--accent-soft)]"
                    : "text-[var(--danger)] border-[var(--danger)]/40 bg-[var(--danger)]/10";

              return (
                <div
                  key={m.name}
                  className={`rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 ${
                    m.comboSupported ? "" : "opacity-60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-[var(--fg-dim)]">
                          #{i + 1}
                        </span>
                        <h3 className="text-sm font-bold text-[var(--fg)]">
                          {m.name}
                        </h3>
                        <span className="rounded-md bg-[var(--surface-raised)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--signal)]">
                          {m.riasec}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[var(--fg-muted)]">
                        {m.fieldGroup}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono text-base font-bold text-[var(--accent)] tabular-nums">
                        {m.fitScore.toFixed(1)}%
                      </div>
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${zoneColor}`}
                      >
                        {zoneLabel} ({m.probability.toFixed(0)}%)
                      </span>
                    </div>
                  </div>

                  {/* 3 components breakdown */}
                  <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11px]">
                    <div className="rounded-lg bg-[var(--surface-raised)] px-2 py-1.5">
                      <div className="text-[var(--fg-dim)]">Học thuật 40%</div>
                      <div className="font-mono font-semibold text-[var(--fg)] tabular-nums">
                        {m.academicScore}%
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--surface-raised)] px-2 py-1.5">
                      <div className="text-[var(--fg-dim)]">RIASEC 35%</div>
                      <div className="font-mono font-semibold text-[var(--fg)] tabular-nums">
                        {m.riasecScore}%
                      </div>
                    </div>
                    <div className="rounded-lg bg-[var(--surface-raised)] px-2 py-1.5">
                      <div className="text-[var(--fg-dim)]">Kỹ năng số 25%</div>
                      <div className="font-mono font-semibold text-[var(--fg)] tabular-nums">
                        {m.digitalScore}%
                      </div>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--fg-muted)]">
                    <span>
                      {m.comboSupported
                        ? `${m.matchingSchoolsCount} trường xét ${combo} · Chuẩn ${m.minCutoff.toFixed(1)}–${m.maxCutoff.toFixed(1)}`
                        : `Chưa có trường xét ${combo} trong bộ 61 trường`}
                    </span>
                    <span className="truncate text-[var(--fg-dim)]">
                      {m.sampleSchools.join(", ")}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 24 Official TT 74/2026 Field Groups */}
        <section
          aria-label="24 khối ngành theo Thông tư 74/2026"
          className="liquid-glass rounded-[var(--radius-lg)] p-5"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[var(--fg)]">
              24 nhóm ngành (170 mã ngành)
            </h2>
            <button
              type="button"
              onClick={() => setShowAll24Groups((v) => !v)}
              className="btn-glass min-h-[44px] px-3.5 text-xs"
            >
              {showAll24Groups ? "Thu gọn" : "Xem cả 24"}
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {visibleFieldGroups.map((fg) => {
              const isOpen = expandedGroup === fg.group;
              return (
                <div
                  key={fg.group}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)]"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() =>
                      setExpandedGroup(isOpen ? null : fg.group)
                    }
                    className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-xs font-semibold text-[var(--fg)]"
                  >
                    <span className="truncate">{fg.group}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      {fg.topFitScore > 0 && (
                        <span className="font-mono text-[var(--accent)] tabular-nums">
                          {fg.topFitScore.toFixed(1)}%
                        </span>
                      )}
                      <span className="font-mono text-[11px] text-[var(--fg-dim)]">
                        {fg.officialMajors.length} mã
                      </span>
                      <CaretDown
                        size={14}
                        className={`transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </span>
                  </button>

                  <div
                    className="glass-accordion-panel"
                    data-open={isOpen ? "true" : "false"}
                  >
                    <div className="glass-accordion-inner">
                      <div className="flex flex-wrap gap-1.5 border-t border-[var(--border)] px-3.5 py-3">
                        {fg.officialMajors.map((om) => (
                          <span
                            key={om.name}
                            className="rounded-lg border border-[var(--border-glass)] bg-[var(--surface-raised)] px-2 py-1 text-[11px] text-[var(--fg-muted)]"
                          >
                            {decodeHtmlEntities(om.name)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
