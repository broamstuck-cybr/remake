import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Clock,
  Exam,
  ListChecks,
  MagnifyingGlass,
  Target,
  TreeStructure,
  X,
} from "@phosphor-icons/react";
import { Chips, LiquidTabs, StorybookHero, type ChipItem } from "../components/pinui";
import {
  FourStateBoundary,
  GlassAccordion,
  NeonLeftRail,
  TreemapDrilldown,
  type GlassAccordionItem,
  type TreemapNode,
} from "../components/sok";
import {
  ALL_CHAPTERS,
  CHAPTERS_WITH_QBANK,
  LEVEL_LABELS,
  NORMALIZED_EXAMS,
  QBANK_QUESTIONS,
  TOTAL_QBANK_COUNT,
  getGradeStats,
  type ChapterWithQBank,
  type ExamCountOption,
} from "./exam/examData";

type TierId = "6.5+" | "8.0+" | "9.0+";

interface TierConfig {
  id: TierId;
  label: string;
  focusTitle: string;
  levels: readonly (1 | 2 | 3)[];
  recommendedCount: ExamCountOption;
  recommendedGrade: "10" | "11" | "12";
  steps: string[];
}

const TIER_CONFIGS: TierConfig[] = [
  {
    id: "6.5+",
    label: "Nền tảng chắc",
    focusTitle: "Ưu tiên câu Nhận biết & Thông hiểu",
    levels: [1, 2],
    recommendedCount: 10,
    recommendedGrade: "10",
    steps: [
      "Hoàn thành nhóm câu Nhận biết trước khi tăng tốc",
      "Ôn lại công thức cốt lõi theo từng chương",
      "Luyện đều lượt 10 câu (15 phút/lượt)",
    ],
  },
  {
    id: "8.0+",
    label: "Bứt phá điểm 8",
    focusTitle: "Cân bằng Thông hiểu & Vận dụng",
    levels: [1, 2, 3],
    recommendedCount: 15,
    recommendedGrade: "12",
    steps: [
      "Kết hợp câu Thông hiểu và Vận dụng theo chuyên đề",
      "Giải toàn bộ đề mục tiêu 7–8 điểm trong kho đề",
      "Giữ tốc độ 1,5 phút mỗi câu ở chế độ phòng thi",
    ],
  },
  {
    id: "9.0+",
    label: "Chinh phục 9+",
    focusTitle: "Trọng tâm Vận dụng cao toàn chương trình",
    levels: [2, 3],
    recommendedCount: 20,
    recommendedGrade: "12",
    steps: [
      "Rà soát toàn bộ câu Vận dụng trong ngân hàng",
      "Đánh dấu câu sai để làm lại ngay sau khi chấm",
      "Thi thử trọn lượt 20 câu không dùng gợi ý",
    ],
  },
];

const TOC_SECTIONS = [
  { id: "muc-tieu", label: "Mục tiêu điểm" },
  { id: "lo-trinh-toan", label: "Toán 8+" },
  { id: "kho-de", label: "Kho đề" },
  { id: "chuong-trinh", label: "Chương GDPT" },
];

function countLevels(levels: readonly (1 | 2 | 3)[]) {
  const mCount = QBANK_QUESTIONS.maths.filter((q) => levels.includes(q.level)).length;
  const pCount = QBANK_QUESTIONS.physics.filter((q) => levels.includes(q.level)).length;
  return { maths: mCount, physics: pCount, total: mCount + pCount };
}

export function ExamPrepPage() {
  const [selectedTier, setSelectedTier] = useState<TierId>("8.0+");
  const [activeSection, setActiveSection] = useState<string>("muc-tieu");

  const [examSubject, setExamSubject] = useState<string>("all");
  const [examGrade, setExamGrade] = useState<string>("all");
  const [examQuery, setExamQuery] = useState<string>("");

  const [chapSubject, setChapSubject] = useState<string>("all");
  const [chapGrade, setChapGrade] = useState<string>("all");
  const [syllabusTab, setSyllabusTab] = useState<string>("syllabus");
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: "-25% 0px -60% 0px" },
    );
    for (const sec of TOC_SECTIONS) {
      const el = document.getElementById(sec.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const activeTierConfig = useMemo(
    () => TIER_CONFIGS.find((t) => t.id === selectedTier) ?? TIER_CONFIGS[1]!,
    [selectedTier],
  );

  const tierStats = useMemo(() => {
    const counts = countLevels(activeTierConfig.levels);
    const matchingExams = NORMALIZED_EXAMS.filter((e) =>
      selectedTier === "6.5+"
        ? e.minutes <= 30
        : selectedTier === "8.0+"
          ? e.target.includes("8") || e.questions >= 18
          : e.questions >= 18,
    );
    return { ...counts, examCount: matchingExams.length };
  }, [activeTierConfig, selectedTier]);

  const mathTracks = useMemo(
    () =>
      ([10, 11, 12] as const).map((grade) => ({
        grade,
        ...getGradeStats("maths", grade),
      })),
    [],
  );

  const examSubjectChips: ChipItem[] = useMemo(() => {
    const mathsCount = NORMALIZED_EXAMS.filter((e) => e.subjectKey === "maths").length;
    const physicsCount = NORMALIZED_EXAMS.filter((e) => e.subjectKey === "physics").length;
    return [
      { id: "all", label: "Tất cả", count: NORMALIZED_EXAMS.length },
      { id: "maths", label: "Toán", count: mathsCount },
      { id: "physics", label: "Vật lý", count: physicsCount },
    ];
  }, []);

  const examGradeChips: ChipItem[] = useMemo(() => {
    const pool =
      examSubject === "all"
        ? NORMALIZED_EXAMS
        : NORMALIZED_EXAMS.filter((e) => e.subjectKey === examSubject);
    return [
      { id: "all", label: "Mọi khối", count: pool.length },
      { id: "10", label: "Khối 10", count: pool.filter((e) => e.grade === 10).length },
      { id: "11", label: "Khối 11", count: pool.filter((e) => e.grade === 11).length },
      { id: "12", label: "Khối 12", count: pool.filter((e) => e.grade === 12).length },
    ];
  }, [examSubject]);

  const filteredExams = useMemo(() => {
    const q = examQuery.trim().toLowerCase();
    return NORMALIZED_EXAMS.filter((e) => {
      if (examSubject !== "all" && e.subjectKey !== examSubject) return false;
      if (examGrade !== "all" && String(e.grade) !== examGrade) return false;
      if (q && !e.title.toLowerCase().includes(q) && !e.subjectLabel.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [examSubject, examGrade, examQuery]);

  const chapSubjectChips: ChipItem[] = useMemo(
    () => [
      { id: "all", label: "Tất cả", count: ALL_CHAPTERS.length },
      {
        id: "maths",
        label: "Toán",
        count: CHAPTERS_WITH_QBANK.filter((c) => c.subjectKey === "maths").length,
      },
      {
        id: "physics",
        label: "Vật lý",
        count: CHAPTERS_WITH_QBANK.filter((c) => c.subjectKey === "physics").length,
      },
      {
        id: "informatics",
        label: "Tin học",
        count: CHAPTERS_WITH_QBANK.filter((c) => c.subjectKey === "informatics").length,
      },
    ],
    [],
  );

  const chapGradeChips: ChipItem[] = useMemo(() => {
    const pool =
      chapSubject === "all"
        ? CHAPTERS_WITH_QBANK
        : CHAPTERS_WITH_QBANK.filter((c) => c.subjectKey === chapSubject);
    return [
      { id: "all", label: "Mọi khối", count: pool.length },
      { id: "10", label: "Khối 10", count: pool.filter((c) => c.grade === 10).length },
      { id: "11", label: "Khối 11", count: pool.filter((c) => c.grade === 11).length },
      { id: "12", label: "Khối 12", count: pool.filter((c) => c.grade === 12).length },
    ];
  }, [chapSubject]);

  const filteredChapters = useMemo(() => {
    return CHAPTERS_WITH_QBANK.filter((c) => {
      if (chapSubject !== "all" && c.subjectKey !== chapSubject) return false;
      if (chapGrade !== "all" && String(c.grade) !== chapGrade) return false;
      return true;
    });
  }, [chapSubject, chapGrade]);

  const accordionItems: GlassAccordionItem[] = useMemo(
    () =>
      filteredChapters.map((chap) => {
        const canPractice = chap.subjectKey === "maths" || chap.subjectKey === "physics";
        const meta =
          chap.questionCount > 0
            ? `${chap.subject} ${chap.grade} · ${chap.questionCount} câu hỏi · ${chap.topics.length} chủ đề`
            : `${chap.subject} ${chap.grade} · Chưa có câu hỏi trong ngân hàng`;

        return {
          id: String(chap.id),
          title: chap.name,
          meta,
          content:
            chap.topics.length > 0 ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {chap.topics.map((t) => (
                    <div
                      key={t.topic}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
                    >
                      <span className="min-w-0 truncate font-medium text-[var(--fg)]">
                        {t.topic}
                      </span>
                      <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 font-mono font-bold text-[var(--accent)] tabular-nums">
                        {t.count}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                  <div className="flex flex-wrap gap-3 text-xs text-[var(--fg-muted)]">
                    <span>Nhận biết: {chap.byLevel[1]}</span>
                    <span>Thông hiểu: {chap.byLevel[2]}</span>
                    <span>Vận dụng: {chap.byLevel[3]}</span>
                  </div>
                  {canPractice && (
                    <Link
                      to={`/phong-thi?subject=${chap.subjectKey}&grade=${chap.grade}&count=10`}
                      className="btn-glass min-h-[44px] px-3.5 py-2 text-xs"
                    >
                      <BookOpen size={14} />
                      <span>Luyện tập</span>
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs text-[var(--fg-muted)]">
                {chap.subjectKey === "informatics"
                  ? "Chương thuộc môn Tin học GDPT 2018; thực hành viết mã tại Phòng Lab."
                  : "Chưa có câu hỏi gán trực tiếp cho chương này trong ngân hàng hiện tại."}
              </p>
            ),
        };
      }),
    [filteredChapters],
  );

  const treemapNodes: TreemapNode[] = useMemo(() => {
    const withQuestions = filteredChapters.filter((c) => c.questionCount > 0);
    if (withQuestions.length === 0) {
      return filteredChapters.map((c) => ({
        id: String(c.id),
        label: c.name,
        value: 1,
        sub: `${c.subject} ${c.grade}`,
      }));
    }

    if (chapSubject !== "all" && chapGrade !== "all") {
      return withQuestions.map((c) => ({
        id: String(c.id),
        label: c.name,
        value: c.questionCount,
        sub: `${c.topics.length} chủ đề`,
      }));
    }

    const groups = new Map<string, ChapterWithQBank[]>();
    for (const c of withQuestions) {
      const key = `${c.subject} ${c.grade}`;
      const arr = groups.get(key) ?? [];
      arr.push(c);
      groups.set(key, arr);
    }

    return Array.from(groups.entries()).map(([groupLabel, chaps]) => ({
      id: `group-${groupLabel}`,
      label: groupLabel,
      value: chaps.reduce((sum, c) => sum + c.questionCount, 0),
      sub: `${chaps.length} chương`,
      children: chaps.map((c) => ({
        id: String(c.id),
        label: c.name,
        value: c.questionCount,
        sub: `${c.topics.length} chủ đề`,
      })),
    }));
  }, [filteredChapters, chapSubject, chapGrade]);

  const selectedChapterFromTree: ChapterWithQBank | null = useMemo(() => {
    if (!selectedChapterId) return null;
    return filteredChapters.find((c) => String(c.id) === selectedChapterId) ?? null;
  }, [filteredChapters, selectedChapterId]);

  const resetExamFilters = () => {
    setExamSubject("all");
    setExamGrade("all");
    setExamQuery("");
  };

  return (
    <main className="mx-auto w-full max-w-[1280px] overflow-x-clip px-4 pt-28 pb-24 md:px-6">
      <StorybookHero
        kicker="Chương trình GDPT 2018"
        title="Luyện thi theo mục tiêu"
        subtitle="Chọn ngưỡng điểm, theo sát đề cương từng chương và vào phòng thi bấm giờ trực tiếp."
      >
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--surface)] px-3.5 py-2.5 text-center">
            <p className="font-mono text-lg font-bold text-[var(--accent)] tabular-nums">
              {NORMALIZED_EXAMS.length}
            </p>
            <p className="text-[11px] font-medium text-[var(--fg-muted)]">Đề mẫu</p>
          </div>
          <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--surface)] px-3.5 py-2.5 text-center">
            <p className="font-mono text-lg font-bold text-[var(--signal)] tabular-nums">
              {ALL_CHAPTERS.length}
            </p>
            <p className="text-[11px] font-medium text-[var(--fg-muted)]">Chương học</p>
          </div>
          <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--surface)] px-3.5 py-2.5 text-center">
            <p className="font-mono text-lg font-bold text-[var(--fg)] tabular-nums">
              {TOTAL_QBANK_COUNT}
            </p>
            <p className="text-[11px] font-medium text-[var(--fg-muted)]">Câu hỏi</p>
          </div>
        </div>
      </StorybookHero>

      <div className="mt-8 grid grid-cols-1 gap-8 xl:grid-cols-[200px_minmax(0,1fr)]">
        <aside className="hidden xl:block">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-glass)] p-4">
            <p className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--fg-dim)]">
              Điều hướng
            </p>
            <NeonLeftRail
              items={TOC_SECTIONS}
              activeId={activeSection}
              onSelect={scrollToSection}
            />
          </div>
        </aside>

        <div className="min-w-0 space-y-12">
          {/* 1. Target Tiers */}
          <section id="muc-tieu" aria-labelledby="heading-muc-tieu" className="scroll-mt-28">
            <h2
              id="heading-muc-tieu"
              className="font-display-serif mb-4 text-2xl font-semibold text-[var(--fg)]"
            >
              Chọn mức điểm mục tiêu
            </h2>

            <div
              role="radiogroup"
              aria-label="Mức điểm mục tiêu"
              className="grid grid-cols-1 gap-4 md:grid-cols-3"
            >
              {TIER_CONFIGS.map((tier) => {
                const active = selectedTier === tier.id;
                const counts = countLevels(tier.levels);
                return (
                  <button
                    key={tier.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setSelectedTier(tier.id)}
                    className={`glass-refract-card liquid-glass flex min-h-[136px] flex-col justify-between p-5 text-left transition-colors ${
                      active
                        ? "border-[var(--accent)] bg-[var(--surface-raised)]"
                        : "hover:border-[var(--border-glass)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="font-mono text-2xl font-bold text-[var(--accent)] tabular-nums">
                          {tier.id}
                        </span>
                        <h3 className="mt-1 text-base font-bold text-[var(--fg)]">{tier.label}</h3>
                      </div>
                      <span
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-full border ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                            : "border-[var(--border-glass)] bg-[var(--surface)] text-[var(--fg-muted)]"
                        }`}
                      >
                        <Target size={16} weight="bold" />
                      </span>
                    </div>
                    <p className="mt-3 text-xs text-[var(--fg-muted)]">
                      {counts.total} câu phù hợp ({counts.maths} Toán · {counts.physics} Lý)
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="glass-tray mt-4">
              <div className="glass-core p-5 md:p-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[var(--accent-soft)] px-3 py-1 font-mono text-xs font-bold text-[var(--accent)]">
                        Kế hoạch {activeTierConfig.id}
                      </span>
                      <span className="text-sm font-semibold text-[var(--fg)]">
                        {activeTierConfig.focusTitle}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {activeTierConfig.levels.map((lvl) => (
                        <span
                          key={lvl}
                          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--fg-muted)]"
                        >
                          Mức {lvl}: {LEVEL_LABELS[lvl]}
                        </span>
                      ))}
                      <span className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-mono text-xs text-[var(--signal)] tabular-nums">
                        {tierStats.total} câu khả dụng · {tierStats.examCount} đề gợi ý
                      </span>
                    </div>

                    <ul className="mt-2 space-y-1.5 text-sm text-[var(--fg-muted)]">
                      {activeTierConfig.steps.map((step) => (
                        <li key={step} className="flex items-start gap-2">
                          <ListChecks size={16} className="mt-0.5 shrink-0 text-[var(--signal)]" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-3">
                    <Link
                      to={`/phong-thi?subject=maths&grade=${activeTierConfig.recommendedGrade}&count=${activeTierConfig.recommendedCount}`}
                      className="btn-glass btn-glass-accent"
                    >
                      <span>Luyện Toán</span>
                      <ArrowRight size={16} weight="bold" />
                    </Link>
                    <Link
                      to={`/phong-thi?subject=physics&grade=${activeTierConfig.recommendedGrade}&count=${activeTierConfig.recommendedCount}`}
                      className="btn-glass"
                    >
                      <span>Luyện Lý</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Toán 10/11/12 "8+" Quick Tracks */}
          <section id="lo-trinh-toan" aria-labelledby="heading-lo-trinh-toan" className="scroll-mt-28">
            <h2
              id="heading-lo-trinh-toan"
              className="font-display-serif mb-4 text-2xl font-semibold text-[var(--fg)]"
            >
              Lộ trình Toán 8+ theo khối
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {mathTracks.map((track) => (
                <article
                  key={track.grade}
                  className="liquid-glass glass-refract-card flex flex-col justify-between rounded-2xl p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-3 py-1 font-mono text-xs font-semibold text-[var(--signal)]">
                        Khối {track.grade}
                      </span>
                      <span className="font-mono text-xs font-bold text-[var(--accent)] tabular-nums">
                        {track.total} câu
                      </span>
                    </div>
                    <h3 className="mt-3 text-lg font-bold text-[var(--fg)]">
                      Toán {track.grade} · Mục tiêu 8+
                    </h3>
                    <p className="mt-1 text-xs text-[var(--fg-muted)]">
                      {track.chapterCount} chương GDPT · {track.examCount} đề luyện
                    </p>
                    <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--border)] pt-3 text-center">
                      <div className="rounded-xl bg-[var(--surface)] p-2">
                        <p className="font-mono text-sm font-bold text-[var(--fg)] tabular-nums">
                          {track.byLevel[1]}
                        </p>
                        <p className="text-[10px] text-[var(--fg-muted)]">Nhận biết</p>
                      </div>
                      <div className="rounded-xl bg-[var(--surface)] p-2">
                        <p className="font-mono text-sm font-bold text-[var(--fg)] tabular-nums">
                          {track.byLevel[2]}
                        </p>
                        <p className="text-[10px] text-[var(--fg-muted)]">Thông hiểu</p>
                      </div>
                      <div className="rounded-xl bg-[var(--surface)] p-2">
                        <p className="font-mono text-sm font-bold text-[var(--accent)] tabular-nums">
                          {track.byLevel[3]}
                        </p>
                        <p className="text-[10px] text-[var(--fg-muted)]">Vận dụng</p>
                      </div>
                    </div>
                  </div>
                  <Link
                    to={`/phong-thi?subject=maths&grade=${track.grade}`}
                    className="btn-glass btn-glass-accent mt-5 w-full"
                  >
                    <span>Vào phòng thi</span>
                    <ArrowRight size={16} weight="bold" />
                  </Link>
                </article>
              ))}
            </div>
          </section>

          {/* 3. All 15 Exams Filterable List */}
          <section id="kho-de" aria-labelledby="heading-kho-de" className="scroll-mt-28">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <h2
                id="heading-kho-de"
                className="font-display-serif text-2xl font-semibold text-[var(--fg)]"
              >
                Kho đề ôn tập ({NORMALIZED_EXAMS.length})
              </h2>
              <div className="relative w-full sm:w-72">
                <MagnifyingGlass
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--fg-muted)]"
                />
                <input
                  type="search"
                  value={examQuery}
                  onChange={(e) => setExamQuery(e.target.value)}
                  placeholder="Tìm tên đề..."
                  aria-label="Tìm đề ôn tập"
                  className="glass-input pr-11 pl-10"
                />
                {examQuery && (
                  <button
                    type="button"
                    onClick={() => setExamQuery("")}
                    aria-label="Xóa từ khóa"
                    title="Xóa"
                    className="btn-icon-only absolute top-1/2 right-1 h-9 w-9 min-h-[36px] min-w-[36px] -translate-y-1/2 border-0 bg-transparent"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

            <div className="mb-5 flex flex-col gap-2">
              <Chips
                items={examSubjectChips}
                value={examSubject}
                onChange={setExamSubject}
                ariaLabel="Lọc đề theo môn"
              />
              <Chips
                items={examGradeChips}
                value={examGrade}
                onChange={setExamGrade}
                ariaLabel="Lọc đề theo khối"
              />
            </div>

            <FourStateBoundary
              empty={filteredExams.length === 0}
              emptyTitle="Không có đề nào khớp bộ lọc hiện tại."
            >
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
                {filteredExams.map((exam) => (
                  <article
                    key={exam.id}
                    className="liquid-glass flex flex-col justify-between rounded-2xl p-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--signal)]">
                          {exam.subjectLabel} · Lớp {exam.grade}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-[var(--accent)]">
                          Mục tiêu {exam.target}
                        </span>
                      </div>
                      <h3 className="mt-2.5 line-clamp-2 text-sm font-bold leading-snug text-[var(--fg)]">
                        {exam.title}
                      </h3>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                      <div className="flex items-center gap-3 text-xs text-[var(--fg-muted)]">
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Exam size={14} />
                          {exam.questions} câu
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Clock size={14} />
                          {exam.minutes}p
                        </span>
                      </div>
                      <Link
                        to={`/phong-thi?subject=${exam.subjectKey === "informatics" ? "maths" : exam.subjectKey}&grade=${exam.grade}&count=${exam.practiceCount}`}
                        className="btn-glass min-h-[44px] px-3.5 py-2 text-xs"
                      >
                        <span>Làm thử</span>
                        <ArrowRight size={14} weight="bold" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </FourStateBoundary>

            {filteredExams.length === 0 && (
              <div className="mt-3 flex justify-center">
                <button type="button" onClick={resetExamFilters} className="btn-glass">
                  Đặt lại
                </button>
              </div>
            )}
          </section>

          {/* 4. All 57 GDPT Chapters: Accordion + Treemap */}
          <section id="chuong-trinh" aria-labelledby="heading-chuong-trinh" className="scroll-mt-28">
            <h2
              id="heading-chuong-trinh"
              className="font-display-serif mb-4 text-2xl font-semibold text-[var(--fg)]"
            >
              Đề cương {ALL_CHAPTERS.length} chương GDPT
            </h2>

            <div className="mb-4 flex flex-col gap-2">
              <Chips
                items={chapSubjectChips}
                value={chapSubject}
                onChange={(val) => {
                  setChapSubject(val);
                  setSelectedChapterId(null);
                }}
                ariaLabel="Lọc chương theo môn"
              />
              <Chips
                items={chapGradeChips}
                value={chapGrade}
                onChange={(val) => {
                  setChapGrade(val);
                  setSelectedChapterId(null);
                }}
                ariaLabel="Lọc chương theo khối"
              />
            </div>

            <LiquidTabs
              tabs={[
                {
                  id: "syllabus",
                  label: "Danh sách chương",
                  badge: String(filteredChapters.length),
                },
                {
                  id: "treemap",
                  label: "Biểu đồ trọng số",
                  badge: String(
                    filteredChapters.reduce((sum, c) => sum + c.questionCount, 0),
                  ),
                },
              ]}
              activeId={syllabusTab}
              onChange={setSyllabusTab}
            >
              <FourStateBoundary
                empty={filteredChapters.length === 0}
                emptyTitle="Không có chương học nào khớp bộ lọc."
              >
                {syllabusTab === "syllabus" ? (
                  <GlassAccordion
                    key={`${chapSubject}-${chapGrade}`}
                    items={accordionItems}
                    defaultOpenId={accordionItems[0]?.id ?? null}
                  />
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center gap-1.5 text-xs text-[var(--fg-muted)]">
                      <TreeStructure size={15} className="text-[var(--accent)]" />
                      <span>Nhấn nhóm môn để xem chi tiết từng chương theo số câu hỏi</span>
                    </div>

                    <TreemapDrilldown
                      key={`${chapSubject}-${chapGrade}`}
                      items={treemapNodes}
                      title="Trọng số câu hỏi theo chương"
                      onSelect={(id) => setSelectedChapterId(id)}
                    />

                    {selectedChapterFromTree && (
                      <div className="liquid-glass flex flex-col justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center">
                        <div className="min-w-0">
                          <span className="font-mono text-xs font-semibold text-[var(--signal)]">
                            {selectedChapterFromTree.subject} {selectedChapterFromTree.grade}
                          </span>
                          <h3 className="mt-0.5 text-sm font-bold text-[var(--fg)]">
                            {selectedChapterFromTree.name}
                          </h3>
                          <p className="mt-1 text-xs text-[var(--fg-muted)]">
                            {selectedChapterFromTree.questionCount} câu ·{" "}
                            {selectedChapterFromTree.topics.length} chủ đề
                          </p>
                        </div>
                        {(selectedChapterFromTree.subjectKey === "maths" ||
                          selectedChapterFromTree.subjectKey === "physics") && (
                          <Link
                            to={`/phong-thi?subject=${selectedChapterFromTree.subjectKey}&grade=${selectedChapterFromTree.grade}&count=10`}
                            className="btn-glass btn-glass-accent shrink-0"
                          >
                            <span>Luyện tập</span>
                            <ArrowRight size={15} weight="bold" />
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </FourStateBoundary>
            </LiquidTabs>
          </section>
        </div>
      </div>
    </main>
  );
}

export default ExamPrepPage;
