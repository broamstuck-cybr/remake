import { useMemo, useState } from "react";
import {
  ArrowSquareOut,
  Buildings,
  MagnifyingGlass,
  MapPin,
  Phone,
  X,
} from "@phosphor-icons/react";
import { Chips } from "../../components/pinui";
import { BulletTargetBar } from "../../components/sok";
import {
  EXAM_COMBOS,
  computeAdmissionProbability,
  getProbabilityZone,
  getSchoolBadgeCategory,
} from "./edufitEngine";
import type {
  ExamCombo,
  ProbabilityZone,
  SchoolItem,
  SchoolMajor,
} from "./edufitTypes";
import { SchoolLogo } from "./SchoolLogo";

export interface TabSchoolsForecastProps {
  schools: SchoolItem[];
  expectedScore: number;
  combo: ExamCombo;
  onScoreChange: (score: number) => void;
  onComboChange: (combo: ExamCombo) => void;
}

interface AnalyzedMajor {
  major: SchoolMajor;
  probability: number;
  zone: ProbabilityZone;
  matchesCombo: boolean;
}

const REGIONS = [
  "Tất cả",
  "Miền Bắc",
  "Miền Trung",
  "Miền Nam",
  "Miền Tây",
  "Toàn Quốc",
] as const;

const BADGE_CATEGORIES = [
  "Tất cả",
  "Kỹ thuật & CNTT",
  "Kinh tế & Luật",
  "Sư phạm & KHXH",
  "Y Dược",
  "Quân sự & An ninh",
  "Đa ngành & Nghệ thuật",
] as const;

export function TabSchoolsForecast({
  schools,
  expectedScore,
  combo,
  onScoreChange,
  onComboChange,
}: TabSchoolsForecastProps) {
  const [query, setQuery] = useState("");
  const [regionFilter, setRegionFilter] = useState<string>("Tất cả");
  const [badgeFilter, setBadgeFilter] = useState<string>("Tất cả");
  const [selectedCode, setSelectedCode] = useState<string>(
    schools[0]?.code ?? "",
  );

  const regionChips = useMemo(
    () =>
      REGIONS.map((r) => ({
        id: r,
        label: r,
        count:
          r === "Tất cả"
            ? schools.length
            : schools.filter((s) => s.region === r).length,
      })),
    [schools],
  );

  const badgeChips = useMemo(
    () =>
      BADGE_CATEGORIES.map((b) => ({
        id: b,
        label: b,
        count:
          b === "Tất cả"
            ? schools.length
            : schools.filter((s) => getSchoolBadgeCategory(s.badge) === b).length,
      })),
    [schools],
  );

  const filteredSchools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return schools.filter((s) => {
      if (regionFilter !== "Tất cả" && s.region !== regionFilter) return false;
      if (
        badgeFilter !== "Tất cả" &&
        getSchoolBadgeCategory(s.badge) !== badgeFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.short_name.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.badge.toLowerCase().includes(q) ||
        s.majors.some((m) => m.name.toLowerCase().includes(q))
      );
    });
  }, [schools, query, regionFilter, badgeFilter]);

  const activeSchool = useMemo(() => {
    return (
      filteredSchools.find((s) => s.code === selectedCode) ??
      filteredSchools[0] ??
      schools.find((s) => s.code === selectedCode) ??
      schools[0]
    );
  }, [filteredSchools, schools, selectedCode]);

  const zones = useMemo(() => {
    if (!activeSchool) {
      return { safe: [], target: [], stretch: [] };
    }
    const items: AnalyzedMajor[] = activeSchool.majors.map((major) => {
      const probability = computeAdmissionProbability(expectedScore, major.cutoff);
      return {
        major,
        probability,
        zone: getProbabilityZone(probability),
        matchesCombo: major.blocks.includes(combo),
      };
    });

    items.sort((a, b) => {
      if (a.matchesCombo !== b.matchesCombo) return a.matchesCombo ? -1 : 1;
      return b.probability - a.probability;
    });

    return {
      safe: items.filter((i) => i.zone === "safe"),
      target: items.filter((i) => i.zone === "target"),
      stretch: items.filter((i) => i.zone === "stretch"),
    };
  }, [activeSchool, expectedScore, combo]);

  const zoneSections: {
    id: ProbabilityZone;
    title: string;
    subtitle: string;
    items: AnalyzedMajor[];
    accentClass: string;
  }[] = [
    {
      id: "safe",
      title: "Vùng An toàn (≥ 90%)",
      subtitle: "Xác suất trúng tuyển cao, điểm dự kiến vượt chuẩn an toàn.",
      items: zones.safe,
      accentClass: "border-[var(--ok)]/40 text-[var(--ok)]",
    },
    {
      id: "target",
      title: "Vùng Mục tiêu (70–89%)",
      subtitle: "Cạnh tranh khả thi, phù hợp đặt nguyện vọng trọng tâm.",
      items: zones.target,
      accentClass: "border-[var(--accent)]/40 text-[var(--accent)]",
    },
    {
      id: "stretch",
      title: "Vùng Thách thức (< 70%)",
      subtitle: "Điểm chuẩn hiện cao hơn mức dự kiến, cần bứt phá thêm.",
      items: zones.stretch,
      accentClass: "border-[var(--danger)]/40 text-[var(--danger)]",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Search + Region & Badge filters */}
      <section
        aria-label="Tìm kiếm và lọc 61 trường đại học"
        className="liquid-glass rounded-[var(--radius-lg)] p-5"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <label htmlFor="school-search" className="sr-only">
              Tìm trường hoặc ngành học
            </label>
            <MagnifyingGlass
              size={18}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--fg-dim)]"
            />
            <input
              id="school-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên trường, mã trường, ngành học..."
              className="glass-input pr-12 pl-10"
            />
            {query && (
              <button
                type="button"
                aria-label="Xóa từ khóa"
                onClick={() => setQuery("")}
                className="btn-icon-only absolute top-1/2 right-1 -translate-y-1/2 border-none bg-transparent"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <label htmlFor="school-combo" className="sr-only">
              Chọn tổ hợp xét tuyển
            </label>
            <select
              id="school-combo"
              value={combo}
              onChange={(e) => onComboChange(e.target.value as ExamCombo)}
              className="glass-select text-xs font-semibold"
            >
              {EXAM_COMBOS.map((c) => (
                <option key={c.id} value={c.id}>
                  Tổ hợp {c.label} ({c.subjects})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 md:col-span-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--fg)]">Điểm dự kiến</span>
              <span className="font-mono font-bold text-[var(--accent)] tabular-nums">
                {expectedScore.toFixed(2)}
              </span>
            </div>
            <input
              aria-label="Điểm dự kiến xét tuyển"
              type="range"
              min={0}
              max={30}
              step={0.05}
              value={expectedScore}
              onChange={(e) => onScoreChange(parseFloat(e.target.value))}
              className="glass-range mt-1.5"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <div className="text-[11px] font-semibold text-[var(--fg-dim)]">
            Khu vực ({filteredSchools.length} / {schools.length} trường)
          </div>
          <Chips
            items={regionChips}
            value={regionFilter}
            onChange={setRegionFilter}
            ariaLabel="Lọc theo khu vực"
          />
          <div className="mt-1 text-[11px] font-semibold text-[var(--fg-dim)]">
            Nhóm thế mạnh
          </div>
          <Chips
            items={badgeChips}
            value={badgeFilter}
            onChange={setBadgeFilter}
            ariaLabel="Lọc theo nhóm thế mạnh"
          />
        </div>
      </section>

      {/* Main Split: School Cards List + Selected School Forecast */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* School Selector Grid */}
        <section
          aria-label="Danh sách trường đại học"
          className="glass-tray lg:col-span-5"
        >
          <div className="glass-core p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-[var(--fg)]">
                Chọn trường đối chiếu
              </h2>
              <span className="font-mono text-xs text-[var(--fg-muted)] tabular-nums">
                {filteredSchools.length} trường
              </span>
            </div>

            {filteredSchools.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center text-xs text-[var(--fg-muted)]">
                Không có trường phù hợp bộ lọc hiện tại.
              </div>
            ) : (
              <div className="glass-scroll flex max-h-[640px] flex-col gap-2.5 overflow-y-auto pr-1">
                {filteredSchools.map((school) => {
                  const selected = activeSchool?.code === school.code;
                  const matchingComboCount = school.majors.filter((m) =>
                    m.blocks.includes(combo),
                  ).length;

                  return (
                    <button
                      key={school.code}
                      type="button"
                      onClick={() => setSelectedCode(school.code)}
                      aria-pressed={selected}
                      className={`flex min-h-[68px] w-full items-start gap-3 rounded-2xl border p-3 text-left transition-colors ${
                        selected
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                          : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-glass)]"
                      }`}
                    >
                      <SchoolLogo
                        src={school.logo}
                        code={school.code}
                        name={school.short_name}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-sm font-bold text-[var(--fg)]">
                            {school.short_name}
                          </span>
                          <span className="shrink-0 rounded-md bg-[var(--surface-raised)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent)]">
                            {school.code}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-[var(--fg-muted)]">
                          {school.badge}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-[var(--fg-dim)]">
                          <span>{school.region}</span>
                          <span>·</span>
                          <span>
                            {matchingComboCount}/{school.majors.length} ngành xét {combo}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Selected School 3-Zone Breakdown */}
        <section
          aria-label="Phân tầng nguyện vọng theo trường"
          className="liquid-glass rounded-[var(--radius-lg)] p-5 lg:col-span-7"
        >
          {activeSchool ? (
            <div className="flex flex-col gap-5">
              {/* School Header */}
              <div className="flex flex-wrap items-start gap-4 border-b border-[var(--border)] pb-4">
                <SchoolLogo
                  src={activeSchool.logo}
                  code={activeSchool.code}
                  name={activeSchool.name}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--accent)]">
                      {activeSchool.code}
                    </span>
                    <span className="rounded-full border border-[var(--border-glass)] px-2.5 py-0.5 text-[11px] text-[var(--fg-muted)]">
                      {activeSchool.region}
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-lg font-bold text-[var(--fg)]">
                    {activeSchool.name}
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-[var(--signal)]">
                    {activeSchool.badge}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--fg-muted)]">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={14} className="shrink-0 text-[var(--fg-dim)]" />
                      <span>{activeSchool.address}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Phone size={14} className="shrink-0 text-[var(--fg-dim)]" />
                      <span className="font-mono">{activeSchool.hotline}</span>
                    </span>
                    {activeSchool.website && (
                      <a
                        href={activeSchool.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
                      >
                        <span>Trang tuyển sinh</span>
                        <ArrowSquareOut size={14} />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* 3 Probability Zones */}
              <div className="flex flex-col gap-4">
                {zoneSections.map((sec) => (
                  <div
                    key={sec.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3
                          className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-0.5 text-xs font-bold ${sec.accentClass}`}
                        >
                          {sec.title}
                        </h3>
                        <p className="mt-1 text-xs text-[var(--fg-muted)]">
                          {sec.subtitle}
                        </p>
                      </div>
                      <span className="font-mono text-xs text-[var(--fg-dim)] tabular-nums">
                        {sec.items.length} ngành
                      </span>
                    </div>

                    {sec.items.length === 0 ? (
                      <p className="text-xs text-[var(--fg-dim)]">
                        Không có ngành nào của trường rơi vào vùng này ở mức {expectedScore.toFixed(2)} điểm.
                      </p>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {sec.items.map(({ major, probability, zone, matchesCombo }) => (
                          <div
                            key={major.name}
                            className={`flex flex-col gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-3 transition-opacity ${
                              matchesCombo ? "" : "opacity-55"
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--signal)]">
                                  {major.riasec}
                                </span>
                                <span className="text-[var(--fg-dim)]">
                                  Tổ hợp: {major.blocks.join(", ")}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                {matchesCombo ? (
                                  <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                                    Phù hợp tổ hợp {combo}
                                  </span>
                                ) : (
                                  <span className="rounded-full border border-[var(--border-glass)] px-2 py-0.5 text-[10px] text-[var(--fg-muted)]">
                                    Không xét {combo} — xét: {major.blocks.join(", ")}
                                  </span>
                                )}
                                <span
                                  className={`font-mono font-bold tabular-nums ${
                                    zone === "safe"
                                      ? "text-[var(--ok)]"
                                      : zone === "target"
                                        ? "text-[var(--accent)]"
                                        : "text-[var(--danger)]"
                                  }`}
                                >
                                  {probability.toFixed(1)}%
                                </span>
                              </div>
                            </div>

                            <BulletTargetBar
                              label={major.name}
                              actual={expectedScore}
                              target={major.cutoff}
                              max={30}
                              unit="đ"
                              statusLabel={
                                matchesCombo
                                  ? `Chuẩn ${major.cutoff.toFixed(2)}`
                                  : `Ngoài tổ hợp ${combo}`
                              }
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-xs text-[var(--fg-muted)]">
              <Buildings size={28} className="text-[var(--fg-dim)]" />
              <span>Chọn một trường ở cột bên trái để xem dự phóng chi tiết.</span>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
