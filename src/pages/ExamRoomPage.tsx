import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Clock,
  Flag,
  Lightbulb,
  Pause,
  Play,
  Trophy,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react";
import { Chips, StorybookHero, type ChipItem } from "../components/pinui";
import {
  CircularProgressRing,
  FourStateBoundary,
  GlassModal,
} from "../components/sok";
import { addExamAttempt, getExamHistory, type ExamAttempt } from "../lib/storage";
import {
  LEVEL_LABELS,
  getPoolQuestions,
  subjectKeyToLabel,
  type ExamCountOption,
  type GradeFilter,
  type NormalizedQuestion,
  type QBankOptionKey,
  type QBankSubject,
} from "./exam/examData";
import { createSeed, pickExamQuestions } from "./exam/SeededShuffle";

type RoomPhase = "setup" | "active" | "submitted";

const OPTION_KEYS: readonly QBankOptionKey[] = ["A", "B", "C", "D"];
const COUNT_OPTIONS: readonly ExamCountOption[] = [5, 10, 15, 20];
const DRAFT_KEY = "ts_v2_exam_room_draft";

interface ExamDraft {
  subject: QBankSubject;
  grade: GradeFilter;
  count: ExamCountOption;
  seed: number;
  questions: NormalizedQuestion[];
  answers: Record<number, QBankOptionKey>;
  flaggedIds: number[];
  currentIndex: number;
  secondsLeft: number;
  totalSeconds: number;
  paused: boolean;
}

function parseSubject(raw: string | null): QBankSubject {
  if (raw === "physics" || raw === "vat-ly" || raw === "2") return "physics";
  return "maths";
}

function parseGrade(raw: string | null, subject: QBankSubject): GradeFilter {
  if (raw === "10" || raw === "11" || raw === "12") return raw;
  if (raw === "other" && subject === "maths") return "other";
  return "all";
}

function parseCount(raw: string | null): ExamCountOption {
  const n = Number(raw);
  if (n === 5 || n === 10 || n === 15 || n === 20) return n;
  if (Number.isFinite(n) && n > 0) {
    if (n <= 7) return 5;
    if (n <= 12) return 10;
    if (n <= 17) return 15;
    return 20;
  }
  return 10;
}

function formatMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatAttemptDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function readDraft(): ExamDraft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ExamDraft;
    if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveDraft(draft: ExamDraft | null): void {
  try {
    if (!draft) {
      sessionStorage.removeItem(DRAFT_KEY);
    } else {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    }
  } catch {
    // ignore storage limits
  }
}

export function ExamRoomPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const hasExplicitQuery =
    searchParams.has("subject") || searchParams.has("grade") || searchParams.has("count");

  const initialDraft = useMemo(
    () => (hasExplicitQuery ? null : readDraft()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const initialSubject = initialDraft?.subject ?? parseSubject(searchParams.get("subject"));
  const initialGrade =
    initialDraft?.grade ?? parseGrade(searchParams.get("grade"), initialSubject);
  const initialCount = initialDraft?.count ?? parseCount(searchParams.get("count"));

  const [subject, setSubject] = useState<QBankSubject>(initialSubject);
  const [grade, setGrade] = useState<GradeFilter>(initialGrade);
  const [count, setCount] = useState<ExamCountOption>(initialCount);
  const [seed, setSeed] = useState<number>(initialDraft?.seed ?? createSeed);

  const [phase, setPhase] = useState<RoomPhase>(initialDraft ? "active" : "setup");
  const [questions, setQuestions] = useState<NormalizedQuestion[]>(
    initialDraft?.questions ?? [],
  );
  const [answers, setAnswers] = useState<Record<number, QBankOptionKey>>(
    initialDraft?.answers ?? {},
  );
  const [flaggedIds, setFlaggedIds] = useState<number[]>(initialDraft?.flaggedIds ?? []);
  const [currentIndex, setCurrentIndex] = useState<number>(initialDraft?.currentIndex ?? 0);
  const [totalSeconds, setTotalSeconds] = useState<number>(initialDraft?.totalSeconds ?? 0);
  const [secondsLeft, setSecondsLeft] = useState<number>(initialDraft?.secondsLeft ?? 0);
  const [paused, setPaused] = useState<boolean>(initialDraft?.paused ?? false);

  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<string>("all");
  const [history, setHistory] = useState<ExamAttempt[]>(() => getExamHistory());

  const submittedLockRef = useRef(false);

  // Sync URL params cleanly on setup screen when user picks filters
  const syncParams = useCallback(
    (nextSubj: QBankSubject, nextGrade: GradeFilter, nextCount: ExamCountOption) => {
      setSearchParams(
        { subject: nextSubj, grade: nextGrade, count: String(nextCount) },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  const handleSubjectChange = (nextId: string) => {
    const nextSubj = nextId === "physics" ? "physics" : "maths";
    const nextGrade: GradeFilter =
      nextSubj === "physics" && grade === "other" ? "all" : grade;
    setSubject(nextSubj);
    setGrade(nextGrade);
    syncParams(nextSubj, nextGrade, count);
  };

  const handleGradeChange = (nextId: string) => {
    const nextGrade = parseGrade(nextId, subject);
    setGrade(nextGrade);
    syncParams(subject, nextGrade, count);
  };

  const handleCountChange = (nextId: string) => {
    const nextCount = parseCount(nextId);
    setCount(nextCount);
    syncParams(subject, grade, nextCount);
  };

  const availablePool = useMemo(
    () => getPoolQuestions(subject, grade),
    [subject, grade],
  );

  const startExamWithSeed = useCallback(
    (nextSeed: number, customQuestions?: NormalizedQuestion[]) => {
      const picked =
        customQuestions ??
        pickExamQuestions({
          subject,
          grade,
          count,
          seed: nextSeed,
        });
      if (picked.length === 0) return;

      const secs = picked.length * 90;
      submittedLockRef.current = false;
      setSeed(nextSeed);
      setQuestions(picked);
      setAnswers({});
      setFlaggedIds([]);
      setCurrentIndex(0);
      setTotalSeconds(secs);
      setSecondsLeft(secs);
      setPaused(false);
      setConfirmSubmitOpen(false);
      setReviewFilter("all");
      setPhase("active");
    },
    [subject, grade, count],
  );

  const submitExam = useCallback(() => {
    if (submittedLockRef.current || questions.length === 0) return;
    submittedLockRef.current = true;

    let correctCount = 0;
    for (const q of questions) {
      if (answers[q.id] === q.answer) correctCount += 1;
    }
    const total = questions.length;
    const score = Math.round((correctCount / total) * 100) / 10;
    const attempt: ExamAttempt = {
      id: `exam-${Date.now()}`,
      subject: subjectKeyToLabel(subject),
      grade: grade === "all" ? "Tổng hợp" : grade === "other" ? "Lớp 2–9" : Number(grade),
      score,
      correct: correctCount,
      total,
      date: new Date().toISOString(),
    };
    addExamAttempt(attempt);
    setHistory(getExamHistory());
    saveDraft(null);
    setConfirmSubmitOpen(false);
    setPaused(false);
    setPhase("submitted");
  }, [answers, grade, questions, subject]);

  // Persist active draft + beforeunload leave-safe guard
  useEffect(() => {
    if (phase !== "active") {
      saveDraft(null);
      return;
    }
    saveDraft({
      subject,
      grade,
      count,
      seed,
      questions,
      answers,
      flaggedIds,
      currentIndex,
      secondsLeft,
      totalSeconds,
      paused,
    });
  }, [
    phase,
    subject,
    grade,
    count,
    seed,
    questions,
    answers,
    flaggedIds,
    currentIndex,
    secondsLeft,
    totalSeconds,
    paused,
  ]);

  useEffect(() => {
    if (phase !== "active") return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [phase]);

  // Countdown tick + auto-submit at 0
  useEffect(() => {
    if (phase !== "active" || paused) return;
    if (secondsLeft <= 0) {
      submitExam();
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, paused, secondsLeft, submitExam]);

  const currentQuestion = questions[currentIndex];
  const answeredCount = useMemo(
    () => questions.filter((q) => Boolean(answers[q.id])).length,
    [questions, answers],
  );
  const unansweredCount = questions.length - answeredCount;

  const selectAnswer = useCallback((questionId: number, option: QBankOptionKey) => {
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
  }, []);

  const toggleFlag = useCallback((questionId: number) => {
    setFlaggedIds((prev) =>
      prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [...prev, questionId],
    );
  }, []);

  // Keyboard shortcuts during active exam: 1-4 / A-D, ArrowLeft/Right, F to flag
  useEffect(() => {
    if (phase !== "active" || paused || confirmSubmitOpen || !currentQuestion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      const key = e.key.toUpperCase();
      if (key === "1" || key === "A") {
        e.preventDefault();
        selectAnswer(currentQuestion.id, "A");
      } else if (key === "2" || key === "B") {
        e.preventDefault();
        selectAnswer(currentQuestion.id, "B");
      } else if (key === "3" || key === "C") {
        e.preventDefault();
        selectAnswer(currentQuestion.id, "C");
      } else if (key === "4" || key === "D") {
        e.preventDefault();
        selectAnswer(currentQuestion.id, "D");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCurrentIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1));
      } else if (key === "F") {
        e.preventDefault();
        toggleFlag(currentQuestion.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    phase,
    paused,
    confirmSubmitOpen,
    currentQuestion,
    questions.length,
    selectAnswer,
    toggleFlag,
  ]);

  const handleRequestSubmit = () => {
    if (unansweredCount > 0) {
      setConfirmSubmitOpen(true);
    } else {
      submitExam();
    }
  };

  const subjectChips: ChipItem[] = useMemo(
    () => [
      { id: "maths", label: "Toán", count: getPoolQuestions("maths", "all").length },
      { id: "physics", label: "Vật lý", count: getPoolQuestions("physics", "all").length },
    ],
    [],
  );

  const gradeChips: ChipItem[] = useMemo(() => {
    const base: ChipItem[] = [
      { id: "all", label: "Tất cả", count: getPoolQuestions(subject, "all").length },
      { id: "10", label: "Lớp 10", count: getPoolQuestions(subject, "10").length },
      { id: "11", label: "Lớp 11", count: getPoolQuestions(subject, "11").length },
      { id: "12", label: "Lớp 12", count: getPoolQuestions(subject, "12").length },
    ];
    if (subject === "maths") {
      base.push({
        id: "other",
        label: "Khác (≤9)",
        count: getPoolQuestions("maths", "other").length,
      });
    }
    return base;
  }, [subject]);

  const countChips: ChipItem[] = useMemo(
    () =>
      COUNT_OPTIONS.map((c) => ({
        id: String(c),
        label: `${c} câu`,
      })),
    [],
  );

  const resultSummary = useMemo(() => {
    if (questions.length === 0) return { correct: 0, total: 0, score: 0, elapsed: 0 };
    let correct = 0;
    for (const q of questions) {
      if (answers[q.id] === q.answer) correct += 1;
    }
    const total = questions.length;
    const score = Math.round((correct / total) * 100) / 10;
    return {
      correct,
      total,
      score,
      elapsed: Math.max(0, totalSeconds - secondsLeft),
    };
  }, [questions, answers, totalSeconds, secondsLeft]);

  const reviewQuestions = useMemo(() => {
    if (reviewFilter === "wrong") {
      return questions.filter((q) => answers[q.id] !== q.answer);
    }
    if (reviewFilter === "flagged") {
      return questions.filter((q) => flaggedIds.includes(q.id));
    }
    return questions;
  }, [questions, answers, flaggedIds, reviewFilter]);

  const timerTone =
    secondsLeft <= 60
      ? "text-[var(--danger)]"
      : secondsLeft <= totalSeconds * 0.2
        ? "text-[var(--warn)]"
        : "text-[var(--fg)]";

  return (
    <main className="mx-auto w-full max-w-[1280px] overflow-x-clip px-4 pt-28 pb-24 md:px-6">
      {phase === "setup" && (
        <div className="space-y-8">
          <StorybookHero
            kicker="Phòng thi bấm giờ"
            title="Làm bài trực tuyến"
            subtitle="Chọn môn học, khối lớp và số lượng câu hỏi. Hệ thống chấm điểm thang 10 ngay sau khi nộp."
          >
            <Link to="/luyen-thi" className="btn-glass">
              <ArrowLeft size={16} />
              <span>Kho đề</span>
            </Link>
          </StorybookHero>

          <section aria-label="Cấu hình đề thi" className="glass-tray">
            <div className="glass-core p-5 md:p-7">
              <div className="space-y-5">
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                    Môn thi
                  </p>
                  <Chips
                    items={subjectChips}
                    value={subject}
                    onChange={handleSubjectChange}
                    ariaLabel="Chọn môn thi"
                  />
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                    Khối lớp
                  </p>
                  <Chips
                    items={gradeChips}
                    value={grade}
                    onChange={handleGradeChange}
                    ariaLabel="Chọn khối lớp"
                  />
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--fg-muted)]">
                    Số câu hỏi
                  </p>
                  <Chips
                    items={countChips}
                    value={String(count)}
                    onChange={handleCountChange}
                    ariaLabel="Chọn số câu hỏi"
                  />
                </div>

                <div className="flex flex-col justify-between gap-4 border-t border-[var(--border)] pt-5 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--fg-muted)]">
                    <span className="rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-3 py-1 font-mono font-semibold text-[var(--signal)] tabular-nums">
                      {availablePool.length} câu khả dụng
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                      <Clock size={15} />
                      Thời gian: {formatMMSS(Math.min(count, availablePool.length) * 90)}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={availablePool.length === 0}
                    onClick={() => startExamWithSeed(createSeed())}
                    className="btn-glass btn-glass-accent px-6"
                  >
                    <span>Bắt đầu</span>
                    <ArrowRight size={16} weight="bold" />
                  </button>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {phase === "active" && currentQuestion && (
        <div className="space-y-6">
          {/* Top HUD bar */}
          <section
            aria-label="Thanh trạng thái bài thi"
            className="liquid-glass flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4"
          >
            <div className="flex items-center gap-4">
              <CircularProgressRing
                value={answeredCount}
                max={questions.length}
                size={60}
                strokeWidth={5}
                label={`${answeredCount}/${questions.length}`}
              />
              <div>
                <p className="text-xs font-semibold text-[var(--signal)]">
                  {subjectKeyToLabel(subject)} ·{" "}
                  {grade === "all"
                    ? "Tất cả khối"
                    : grade === "other"
                      ? "Lớp 2–9"
                      : `Lớp ${grade}`}
                </p>
                <p className="text-sm font-bold text-[var(--fg)]">
                  Câu {currentIndex + 1} / {questions.length}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div
                aria-live="off"
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-4 font-mono text-base font-bold tabular-nums ${timerTone}`}
              >
                <Clock size={17} />
                <span>{formatMMSS(secondsLeft)}</span>
              </div>

              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={paused ? "Tiếp tục" : "Tạm dừng"}
                title={paused ? "Tiếp tục" : "Tạm dừng"}
                className="btn-icon-only"
              >
                {paused ? <Play size={18} weight="fill" /> : <Pause size={18} weight="fill" />}
              </button>

              <button
                type="button"
                onClick={handleRequestSubmit}
                className="btn-glass btn-glass-accent"
              >
                Nộp bài
              </button>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
            {/* Question Area */}
            <section aria-label="Nội dung câu hỏi" className="glass-tray relative">
              <div className="glass-core p-5 md:p-7">
                {paused ? (
                  <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 text-center">
                    <Pause size={34} className="text-[var(--accent)]" />
                    <div>
                      <h2 className="text-lg font-bold text-[var(--fg)]">Đang tạm dừng</h2>
                      <p className="mt-1 text-xs text-[var(--fg-muted)]">
                        Đồng hồ đã dừng. Nhấn tiếp tục để làm tiếp câu {currentIndex + 1}.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPaused(false)}
                      className="btn-glass btn-glass-accent"
                    >
                      <Play size={16} weight="fill" />
                      <span>Tiếp tục</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-3 py-1 font-mono text-xs font-semibold text-[var(--accent)]">
                          Lớp {currentQuestion.grade}
                        </span>
                        <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--fg-muted)]">
                          {currentQuestion.topic}
                        </span>
                        <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs text-[var(--signal)]">
                          {LEVEL_LABELS[currentQuestion.level]}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleFlag(currentQuestion.id)}
                        aria-label="Đánh dấu xem lại"
                        aria-pressed={flaggedIds.includes(currentQuestion.id)}
                        title="Đánh dấu"
                        className={`btn-icon-only ${
                          flaggedIds.includes(currentQuestion.id)
                            ? "!border-[var(--warn)] !bg-[var(--accent-soft)] !text-[var(--warn)]"
                            : ""
                        }`}
                      >
                        <Flag
                          size={18}
                          weight={flaggedIds.includes(currentQuestion.id) ? "fill" : "regular"}
                        />
                      </button>
                    </div>

                    <h2 className="text-base font-semibold leading-relaxed text-[var(--fg)] md:text-lg">
                      {currentQuestion.q}
                    </h2>

                    <div className="space-y-2.5" role="radiogroup" aria-label="Các đáp án">
                      {OPTION_KEYS.map((optKey) => {
                        const chosen = answers[currentQuestion.id] === optKey;
                        return (
                          <button
                            key={optKey}
                            type="button"
                            role="radio"
                            aria-checked={chosen}
                            onClick={() => selectAnswer(currentQuestion.id, optKey)}
                            className={`flex min-h-[52px] w-full items-center gap-3.5 rounded-2xl border px-4 py-3 text-left transition-colors ${
                              chosen
                                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]"
                                : "border-[var(--border-glass)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--accent)]"
                            }`}
                          >
                            <span
                              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold ${
                                chosen
                                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                                  : "border border-[var(--border-glass)] bg-[var(--surface-raised)] text-[var(--fg-muted)]"
                              }`}
                            >
                              {optKey}
                            </span>
                            <span className="text-sm font-medium leading-snug">
                              {currentQuestion.options[optKey]}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
                      <button
                        type="button"
                        disabled={currentIndex === 0}
                        onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                        className="btn-glass disabled:opacity-40"
                      >
                        <ArrowLeft size={16} />
                        <span>Câu trước</span>
                      </button>

                      <span className="hidden font-mono text-[11px] text-[var(--fg-dim)] sm:inline">
                        Phím 1–4 / A–D · Mũi tên · F
                      </span>

                      <button
                        type="button"
                        disabled={currentIndex >= questions.length - 1}
                        onClick={() =>
                          setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
                        }
                        className="btn-glass disabled:opacity-40"
                      >
                        <span>Câu tiếp</span>
                        <ArrowRight size={16} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Question Navigator Grid */}
            <aside aria-label="Bảng câu hỏi" className="liquid-glass h-fit rounded-2xl p-4">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--fg)]">Danh sách câu</span>
                <span className="font-mono text-[var(--fg-muted)] tabular-nums">
                  {answeredCount}/{questions.length}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const isCurrent = idx === currentIndex;
                  const isAnswered = Boolean(answers[q.id]);
                  const isFlagged = flaggedIds.includes(q.id);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      aria-label={`Câu ${idx + 1}${isAnswered ? ", đã chọn" : ""}${isFlagged ? ", đã đánh dấu" : ""}`}
                      className={`relative inline-flex min-h-[44px] items-center justify-center rounded-xl border font-mono text-xs font-bold tabular-nums transition-colors ${
                        isCurrent
                          ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                          : isAnswered
                            ? "border-[var(--signal)] bg-[var(--signal-soft)] text-[var(--signal)]"
                            : "border-[var(--border-glass)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--accent)]"
                      }`}
                    >
                      {idx + 1}
                      {isFlagged && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1 right-1 h-2 w-2 rounded-full bg-[var(--warn)]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 space-y-1.5 border-t border-[var(--border)] pt-3 text-[11px] text-[var(--fg-muted)]">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
                  <span>Đang xem</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--signal)]" />
                  <span>Đã trả lời</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--warn)]" />
                  <span>Đánh dấu xem lại</span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}

      {phase === "submitted" && (
        <div className="space-y-8">
          <section aria-label="Kết quả bài thi" className="glass-tray">
            <div className="glass-core p-6 md:p-8">
              <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div className="flex items-center gap-5">
                  <CircularProgressRing
                    value={resultSummary.score}
                    max={10}
                    size={92}
                    strokeWidth={7}
                    label={`${resultSummary.score.toFixed(1)}`}
                  />
                  <div>
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--accent)]">
                      <Trophy size={15} weight="fill" />
                      <span>Kết quả bài làm</span>
                    </span>
                    <h1 className="font-display-serif mt-1 text-2xl font-semibold text-[var(--fg)] md:text-3xl">
                      Đúng {resultSummary.correct} / {resultSummary.total} câu
                    </h1>
                    <p className="mt-1 text-xs text-[var(--fg-muted)]">
                      {subjectKeyToLabel(subject)} · Thời gian làm:{" "}
                      {formatMMSS(resultSummary.elapsed)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => startExamWithSeed(seed, questions)}
                    className="btn-glass"
                  >
                    Làm lại
                  </button>
                  <button
                    type="button"
                    onClick={() => startExamWithSeed(createSeed())}
                    className="btn-glass btn-glass-accent"
                  >
                    Đề mới
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhase("setup")}
                    className="btn-glass"
                  >
                    Đổi cấu hình
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section aria-label="Chi tiết đáp án" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display-serif text-xl font-semibold text-[var(--fg)]">
                Giải thích từng câu
              </h2>
              <Chips
                items={[
                  { id: "all", label: "Tất cả", count: questions.length },
                  {
                    id: "wrong",
                    label: "Câu sai",
                    count: questions.filter((q) => answers[q.id] !== q.answer).length,
                  },
                  { id: "flagged", label: "Đã đánh dấu", count: flaggedIds.length },
                ]}
                value={reviewFilter}
                onChange={setReviewFilter}
                ariaLabel="Lọc câu đã chấm"
              />
            </div>

            <FourStateBoundary
              empty={reviewQuestions.length === 0}
              emptyTitle="Không có câu hỏi nào trong nhóm lọc này."
            >
              <div className="space-y-4">
                {reviewQuestions.map((q) => {
                  const userChoice = answers[q.id];
                  const isCorrect = userChoice === q.answer;
                  const idx = questions.findIndex((item) => item.id === q.id);
                  return (
                    <article
                      key={q.id}
                      className="liquid-glass rounded-2xl p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[var(--accent)]">
                            Câu {idx + 1}
                          </span>
                          <span className="text-xs text-[var(--fg-muted)]">· {q.topic}</span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isCorrect
                              ? "bg-[var(--signal-soft)] text-[var(--ok)]"
                              : "bg-[var(--surface-raised)] text-[var(--danger)]"
                          }`}
                        >
                          {isCorrect ? (
                            <CheckCircle size={14} weight="fill" />
                          ) : (
                            <XCircle size={14} weight="fill" />
                          )}
                          <span>
                            {isCorrect
                              ? "Chính xác"
                              : userChoice
                                ? `Bạn chọn ${userChoice}`
                                : "Chưa chọn"}
                          </span>
                        </span>
                      </div>

                      <p className="mt-2.5 text-sm font-semibold text-[var(--fg)]">{q.q}</p>

                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {OPTION_KEYS.map((k) => {
                          const isAns = k === q.answer;
                          const isPickedWrong = k === userChoice && !isAns;
                          return (
                            <div
                              key={k}
                              className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-xs ${
                                isAns
                                  ? "border-[var(--ok)] bg-[var(--signal-soft)] text-[var(--fg)]"
                                  : isPickedWrong
                                    ? "border-[var(--danger)] bg-[var(--surface-raised)] text-[var(--fg)]"
                                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
                              }`}
                            >
                              <span className="font-mono font-bold">{k}.</span>
                              <span>{q.options[k]}</span>
                            </div>
                          );
                        })}
                      </div>

                      {q.explain && (
                        <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs leading-relaxed text-[var(--fg-muted)]">
                          <span className="font-semibold text-[var(--fg)]">Giải thích: </span>
                          {q.explain}
                        </div>
                      )}

                      {q.hint && (
                        <div className="mt-2 flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--accent-soft)] p-3 text-xs text-[var(--fg)]">
                          <Lightbulb size={15} className="mt-0.5 shrink-0 text-[var(--accent)]" />
                          <span>
                            <strong>Gợi ý:</strong> {q.hint}
                          </span>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </FourStateBoundary>
          </section>
        </div>
      )}

      {/* Exam History */}
      <section aria-label="Lịch sử làm bài" className="mt-12">
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="font-display-serif text-2xl font-semibold text-[var(--fg)]">
            Lịch sử làm bài
          </h2>
          <span className="font-mono text-xs text-[var(--fg-muted)] tabular-nums">
            {history.length} lượt gần nhất
          </span>
        </div>

        <FourStateBoundary
          empty={history.length === 0}
          emptyTitle="Chưa có lượt thi nào được lưu. Hoàn thành một bài thi để xem điểm tại đây."
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {history.slice(0, 12).map((item) => (
              <div
                key={item.id}
                className="liquid-glass flex items-center justify-between gap-3 rounded-2xl p-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--fg)]">
                    {item.subject} · {typeof item.grade === "number" ? `Lớp ${item.grade}` : item.grade}
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                    Đúng {item.correct}/{item.total} · {formatAttemptDate(item.date)}
                  </p>
                </div>
                <span className="shrink-0 rounded-xl bg-[var(--accent-soft)] px-3 py-1.5 font-mono text-base font-bold text-[var(--accent)] tabular-nums">
                  {item.score.toFixed(1)}
                </span>
              </div>
            ))}
          </div>
        </FourStateBoundary>
      </section>

      {/* Confirm Submit Modal */}
      <GlassModal
        open={confirmSubmitOpen}
        onClose={() => setConfirmSubmitOpen(false)}
        title="Xác nhận nộp bài"
        subtitle={`Bạn còn ${unansweredCount} câu chưa chọn đáp án.`}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-[var(--fg-muted)]">
            <WarningCircle size={20} className="mt-0.5 shrink-0 text-[var(--warn)]" />
            <p>
              Các câu chưa trả lời sẽ tính 0 điểm. Bạn có thể quay lại kiểm tra hoặc nộp ngay.
            </p>
          </div>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(false)}
              className="btn-glass"
            >
              Quay lại
            </button>
            <button
              type="button"
              onClick={submitExam}
              className="btn-glass btn-glass-accent"
            >
              Nộp ngay
            </button>
          </div>
        </div>
      </GlassModal>
    </main>
  );
}

export default ExamRoomPage;
