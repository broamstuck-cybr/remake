import { useEffect, useMemo, useState, type KeyboardEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  BookOpen,
  Check,
  CheckCircle,
  Code,
  Exam,
  Flask,
  Lightbulb,
  Notebook,
  Play,
  XCircle,
} from "@phosphor-icons/react";
import courseData from "../data/python-course.json";
import quizKey1 from "../data/quiz-key-1.json";
import quizKey2 from "../data/quiz-key-2.json";
import quizKey3 from "../data/quiz-key-3.json";
import { runPythonBrowser, type PythonRunResult } from "../engines/pythonRunner";
import {
  getCompletedPythonLessons,
  getPythonQuizScores,
  markPythonLessonDone,
} from "../lib/storage";
import { CopyPastePad, LiquidTabs } from "../components/pinui";
import {
  CircularProgressRing,
  GlassAccordion,
  LineMaskReveal,
  useToast,
} from "../components/sok";

interface TheorySection {
  heading: string;
  content: string;
}

interface CodeSample {
  title: string;
  description: string;
  code: string;
  sample_stdin?: string;
  output?: string;
}

interface PracticeTestCase {
  input: string;
  expected: string;
}

interface PracticeExercise {
  id: number;
  level: string;
  title: string;
  description: string;
  sample_input: string;
  sample_output: string;
  starter_code: string;
  hint: string;
  test_cases: PracticeTestCase[];
}

interface McqQuestion {
  id: number;
  question: string;
  options: string[];
  level: string;
}

interface TfQuestion {
  id: number;
  question: string;
  context?: string;
  items: { id: string; text: string; statement?: string }[];
}

interface SaQuestion {
  id: number;
  question: string;
}

interface LessonExam {
  mcq_questions: McqQuestion[];
  true_false_questions: TfQuestion[];
  short_answer_questions: SaQuestion[];
}

interface HomeworkEssay {
  id: number;
  title: string;
  description: string;
  question: string;
  sample_input: string;
  sample_output: string;
  hint: string;
}

interface LessonItem {
  id: number;
  slug: string;
  number: string;
  title: string;
  subtitle: string;
  category: string;
  sgk_ref: string;
  xp: number;
  summary: string;
  objectives: {
    knowledge: string[];
    skills: string[];
    attitude: string[];
  };
  theory_sections: TheorySection[];
  practice: {
    code_samples: CodeSample[];
    exercises: PracticeExercise[];
  };
  exam: LessonExam;
  homework: {
    essay: HomeworkEssay[];
    exam: LessonExam;
  };
}

interface QuizAnswerKeyEntry {
  mcq: number[];
  tf: boolean[][];
  sa: string[];
  hw?: {
    mcq: number[];
    tf: boolean[][];
    sa: string[];
  };
}

const QUIZ_KEYS: Record<string, QuizAnswerKeyEntry> = {
  ...(quizKey1 as Record<string, QuizAnswerKeyEntry>),
  ...(quizKey2 as Record<string, QuizAnswerKeyEntry>),
  ...(quizKey3 as Record<string, QuizAnswerKeyEntry>),
};

const LESSONS = courseData.lessons as Record<string, LessonItem>;
const CHAPTERS = courseData.chapters as { index: number; title: string; lesson_ids: number[] }[];
const TOTAL_LESSONS = Object.keys(LESSONS).length;

type StageId = "theory" | "samples" | "practice" | "quiz" | "homework";

function sanitizeTheoryHtml(raw: string): string {
  return raw
    .replace(/<figure[^>]*>[\s\S]*?<figcaption[^>]*>([\s\S]*?)<\/figcaption>[\s\S]*?<\/figure>/gi, (_, cap: string) => {
      return `<div class="my-3 rounded-xl border border-[var(--border-glass)] bg-[var(--surface)] px-4 py-2.5 text-xs italic text-[var(--fg-muted)]">${cap}</div>`;
    })
    .replace(/<img[^>]*>/gi, "")
    .replace(/\btext-slate-200\b/g, "text-[var(--fg)]")
    .replace(/\btext-slate-300\b/g, "text-[var(--fg-muted)]")
    .replace(/\btext-slate-400\b/g, "text-[var(--fg-dim)]")
    .replace(/\btext-sky-(300|400)\b/g, "text-[var(--signal)]")
    .replace(/\bbg-slate-(900|950)(\/\d+)?\b/g, "bg-[var(--surface)]")
    .replace(/\bborder-(slate|sky)-(500|700|800)(\/\d+)?\b/g, "border-[var(--border-glass)]");
}

function renderInlineCodeText(text: string) {
  const parts = text.split(/(```python[\s\S]*?```|```[\s\S]*?```|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("```")) {
      const code = part.replace(/^```(?:python)?\n?/, "").replace(/```$/, "");
      return (
        <pre
          key={idx}
          className="my-2 overflow-x-auto rounded-xl border border-[var(--border-glass)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--fg)]"
        >
          <code>{code}</code>
        </pre>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="rounded bg-[var(--surface-raised)] px-1.5 py-0.5 font-mono text-xs text-[var(--accent)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function normalizeOut(s: string): string {
  return s
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();
}

export function PythonCoursePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { pushToast } = useToast();

  const paramLesson = Number(searchParams.get("lesson"));
  const initialLessonId =
    paramLesson >= 1 && paramLesson <= TOTAL_LESSONS && LESSONS[String(paramLesson)]
      ? paramLesson
      : 1;

  const [lessonId, setLessonId] = useState<number>(initialLessonId);
  const [stage, setStage] = useState<StageId>("theory");
  const [doneLessons, setDoneLessons] = useState<number[]>(() => getCompletedPythonLessons());
  const [quizScores, setQuizScores] = useState<Record<string, number>>(() => getPythonQuizScores());

  // Sample runner state
  const [sampleInputs, setSampleInputs] = useState<Record<number, string>>({});
  const [sampleResults, setSampleResults] = useState<Record<number, PythonRunResult>>({});

  // Practice exercise state
  const [activeExIdx, setActiveExIdx] = useState(0);
  const [exCodes, setExCodes] = useState<Record<string, string>>({});
  const [exCustomInput, setExCustomInput] = useState("");
  const [exRunResult, setExRunResult] = useState<PythonRunResult | null>(null);
  const [exTestResults, setExTestResults] = useState<{ pass: boolean; expected: string; got: string; error: string | null }[] | null>(null);
  const [showHint, setShowHint] = useState(false);

  // Quiz state
  const [mcqAnswers, setMcqAnswers] = useState<Record<number, number>>({});
  const [tfAnswers, setTfAnswers] = useState<Record<string, boolean>>({});
  const [saAnswers, setSaAnswers] = useState<Record<number, string>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [quizScore10, setQuizScore10] = useState<number | null>(null);
  const [showAllMcq, setShowAllMcq] = useState(false);

  // Homework state
  const [hwEssayIdx, setHwEssayIdx] = useState(0);
  const [hwCode, setHwCode] = useState("");
  const [hwStdin, setHwStdin] = useState("");
  const [hwRunResult, setHwRunResult] = useState<PythonRunResult | null>(null);

  const lesson = LESSONS[String(lessonId)] ?? LESSONS["1"];
  const keyEntry = QUIZ_KEYS[String(lesson.id)];

  const selectLesson = (id: number) => {
    setLessonId(id);
    setStage("theory");
    setActiveExIdx(0);
    setExRunResult(null);
    setExTestResults(null);
    setShowHint(false);
    setMcqAnswers({});
    setTfAnswers({});
    setSaAnswers({});
    setQuizSubmitted(false);
    setQuizScore10(null);
    setSampleResults({});
    setHwEssayIdx(0);
    setHwCode("");
    setHwRunResult(null);
    setSearchParams({ lesson: String(id) });
  };

  useEffect(() => {
    const firstEx = lesson.practice.exercises[0];
    setExCustomInput(firstEx?.sample_input === "(Không có dữ liệu vào)" ? "" : (firstEx?.sample_input ?? ""));
    const hwItem = lesson.homework.essay[0];
    setHwStdin(hwItem?.sample_input === "(Không có dữ liệu vào)" ? "" : (hwItem?.sample_input ?? ""));
  }, [lesson]);

  const activeEx = lesson.practice.exercises[activeExIdx] ?? lesson.practice.exercises[0];
  const exKey = `${lesson.id}_${activeEx?.id ?? 1}`;
  const currentExCode = exCodes[exKey] ?? activeEx?.starter_code ?? "";

  const handleSelectExercise = (idx: number) => {
    setActiveExIdx(idx);
    const nextEx = lesson.practice.exercises[idx];
    setExCustomInput(
      nextEx?.sample_input === "(Không có dữ liệu vào)" ? "" : (nextEx?.sample_input ?? ""),
    );
    setExRunResult(null);
    setExTestResults(null);
    setShowHint(false);
  };

  const handleRunSample = (idx: number, sample: CodeSample) => {
    const stdin = sampleInputs[idx] ?? sample.sample_stdin ?? "";
    const res = runPythonBrowser(sample.code, stdin);
    setSampleResults((prev) => ({ ...prev, [idx]: res }));
  };

  const handleRunExercise = () => {
    const res = runPythonBrowser(currentExCode, exCustomInput);
    setExRunResult(res);
    setExTestResults(null);
  };

  const handleGradeExercise = () => {
    if (!activeEx) return;
    const outcomes = activeEx.test_cases.map((tc) => {
      const res = runPythonBrowser(currentExCode, tc.input);
      const got = normalizeOut(res.stdout);
      const exp = normalizeOut(tc.expected);
      return {
        pass: !res.error && got === exp,
        expected: exp,
        got: res.error ? res.error : got,
        error: res.error,
      };
    });
    setExTestResults(outcomes);
    const allOk = outcomes.every((o) => o.pass);
    pushToast(
      allOk ? "Đạt tất cả test case" : "Chưa khớp toàn bộ test",
      `${outcomes.filter((o) => o.pass).length}/${outcomes.length} test đạt`,
      allOk ? "success" : "warn",
    );
  };

  const visibleMcq = useMemo(() => {
    const list = lesson.exam.mcq_questions;
    return showAllMcq ? list : list.slice(0, 8);
  }, [lesson.exam.mcq_questions, showAllMcq]);

  const handleSubmitQuiz = () => {
    if (!keyEntry) return;
    let earned = 0;
    let total = 0;

    visibleMcq.forEach((q, idx) => {
      total += 1;
      if (mcqAnswers[idx] === keyEntry.mcq[idx]) earned += 1;
    });

    lesson.exam.true_false_questions.forEach((q, qi) => {
      q.items.forEach((it, ii) => {
        total += 1;
        const k = `${qi}_${it.id}`;
        if (tfAnswers[k] === keyEntry.tf[qi]?.[ii]) earned += 1;
      });
    });

    lesson.exam.short_answer_questions.forEach((_, idx) => {
      total += 1;
      const got = (saAnswers[idx] ?? "").trim().toLowerCase();
      const exp = (keyEntry.sa[idx] ?? "").trim().toLowerCase();
      if (got && got === exp) earned += 1;
    });

    const score10 = total > 0 ? Math.round((earned / total) * 100) / 10 : 0;
    setQuizScore10(score10);
    setQuizSubmitted(true);

    if (score10 >= 5) {
      const nextDone = markPythonLessonDone(lesson.id, score10);
      setDoneLessons(nextDone);
      setQuizScores(getPythonQuizScores());
      pushToast(`Hoàn thành Bài ${lesson.number}`, `Điểm kiểm tra: ${score10}/10`, "success");
    } else {
      const scores = markPythonLessonDone(lesson.id, score10);
      setDoneLessons(scores);
      setQuizScores(getPythonQuizScores());
      pushToast(`Điểm: ${score10}/10`, "Bạn có thể xem đáp án và làm lại để nâng điểm.", "info");
    }
  };

  const handleTabKey = (e: KeyboardEvent<HTMLTextAreaElement>, cur: string, setFn: (v: string) => void) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      setFn(cur.slice(0, start) + "    " + cur.slice(end));
      window.requestAnimationFrame(() => {
        el.selectionStart = start + 4;
        el.selectionEnd = start + 4;
      });
    }
  };

  const progressPct = Math.round((doneLessons.length / TOTAL_LESSONS) * 100);

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 pt-28 pb-24 md:px-6">
      {/* Header */}
      <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
            Khóa Học Python 3 · GDPT 2018
          </p>
          <h1 className="font-display-serif mt-2 text-3xl font-semibold text-[var(--fg)] sm:text-4xl">
            <LineMaskReveal lines={["5 Chương · 17 Bài Học Thực Hành"]} />
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[var(--fg-muted)]">
            Lý thuyết cô đọng, chạy code mẫu tức thì, 5 mức độ bài tập có test tự động và bài kiểm tra cuối bài.
          </p>
        </div>

        <div className="liquid-glass flex items-center gap-4 self-start rounded-2xl px-4 py-3 md:self-auto">
          <CircularProgressRing value={doneLessons.length} max={TOTAL_LESSONS} size={58} label={`${progressPct}%`} />
          <div>
            <div className="text-xs font-semibold text-[var(--fg)]">Tiến độ khóa học</div>
            <div className="mt-0.5 font-mono text-xs text-[var(--fg-muted)] tabular-nums">
              {doneLessons.length}/{TOTAL_LESSONS} bài đã hoàn thành
            </div>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sticky Left Navigation Rail */}
        <aside className="lg:col-span-4 xl:col-span-3">
          <div className="liquid-glass sticky top-24 rounded-2xl p-4">
            <div className="glass-scroll max-h-[72vh] space-y-4 overflow-y-auto pr-1">
              {CHAPTERS.map((chap) => (
                <div key={chap.index}>
                  <h2 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                    {chap.title}
                  </h2>
                  <div className="space-y-1">
                    {chap.lesson_ids.map((id) => {
                      const l = LESSONS[String(id)];
                      if (!l) return null;
                      const active = l.id === lesson.id;
                      const done = doneLessons.includes(l.id);
                      const bestScore = quizScores[String(l.id)];
                      return (
                        <button
                          key={l.id}
                          type="button"
                          data-active={active}
                          onClick={() => selectLesson(l.id)}
                          className="neon-left-rail-item flex w-full items-start justify-between gap-2 py-2 text-left text-xs text-[var(--fg-muted)] hover:text-[var(--fg)]"
                        >
                          <span className={active ? "font-semibold text-[var(--accent)]" : "font-medium"}>
                            <span className="mr-1.5 font-mono text-[11px] opacity-75">{l.number}.</span>
                            {l.title}
                          </span>
                          <span className="flex shrink-0 items-center gap-1 pt-0.5">
                            {typeof bestScore === "number" && (
                              <span className="font-mono text-[10px] text-[var(--signal)]">
                                {bestScore}
                              </span>
                            )}
                            {done && <CheckCircle size={14} weight="fill" className="text-[var(--ok)]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Main Lesson Stage */}
        <section className="space-y-5 lg:col-span-8 xl:col-span-9">
          <div className="glass-tray">
            <div className="glass-core liquid-glass p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--signal)]">
                    Bài {lesson.number} · {lesson.sgk_ref} · +{lesson.xp} XP
                  </span>
                  <h2 className="font-display-serif mt-1 text-2xl font-semibold text-[var(--fg)]">
                    {lesson.title}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--fg-muted)]">{lesson.subtitle}</p>
                </div>

                {doneLessons.includes(lesson.id) ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ok)]/40 bg-[var(--ok)]/10 px-3 py-1 text-xs font-semibold text-[var(--ok)]">
                    <CheckCircle size={15} weight="fill" />
                    Đã hoàn thành
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const next = markPythonLessonDone(lesson.id);
                      setDoneLessons(next);
                      pushToast(`Đã đánh dấu hoàn thành Bài ${lesson.number}`, undefined, "success");
                    }}
                    className="btn-glass text-xs"
                  >
                    <Check size={14} />
                    <span>Đánh dấu xong</span>
                  </button>
                )}
              </div>

              <div className="mt-5">
                <LiquidTabs
                  tabs={[
                    { id: "theory", label: "Lý thuyết" },
                    { id: "samples", label: "Code mẫu", badge: String(lesson.practice.code_samples.length) },
                    { id: "practice", label: "Thực hành", badge: String(lesson.practice.exercises.length) },
                    { id: "quiz", label: "Kiểm tra" },
                    { id: "homework", label: "BTVN" },
                  ]}
                  activeId={stage}
                  onChange={(id) => setStage(id as StageId)}
                >
                  {/* 1. Lý thuyết */}
                  {stage === "theory" && (
                    <div className="space-y-5 pt-3">
                      <div className="grid gap-3 md:grid-cols-3">
                        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--accent)]">
                            <BookOpen size={14} />
                            <span>Kiến thức</span>
                          </div>
                          <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--fg-muted)]">
                            {lesson.objectives.knowledge.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--signal)]">
                            <Code size={14} />
                            <span>Kĩ năng</span>
                          </div>
                          <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--fg-muted)]">
                            {lesson.objectives.skills.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
                          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[var(--fg)]">
                            <Lightbulb size={14} />
                            <span>Thái độ</span>
                          </div>
                          <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--fg-muted)]">
                            {lesson.objectives.attitude.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      <div className="space-y-4">
                        {lesson.theory_sections.map((sec, idx) => (
                          <article
                            key={idx}
                            className="rounded-2xl border border-[var(--border-glass)] bg-[var(--surface)] p-5"
                          >
                            <h3 className="text-base font-semibold text-[var(--fg)]">{sec.heading}</h3>
                            <div
                              className="mt-2.5 space-y-2.5 text-sm leading-relaxed text-[var(--fg-muted)] [&_code]:rounded [&_code]:bg-[var(--surface-raised)] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_code]:text-[var(--accent)] [&_strong]:text-[var(--fg)] [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-[var(--border)] [&_td]:p-2 [&_th]:border [&_th]:border-[var(--border)] [&_th]:p-2"
                              dangerouslySetInnerHTML={{ __html: sanitizeTheoryHtml(sec.content) }}
                            />
                          </article>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 2. Code mẫu */}
                  {stage === "samples" && (
                    <div className="space-y-6 pt-3">
                      {lesson.practice.code_samples.map((cs, idx) => {
                        const runRes = sampleResults[idx];
                        return (
                          <div key={idx} className="space-y-3 rounded-2xl border border-[var(--border-glass)] bg-[var(--surface)] p-4">
                            <div>
                              <h3 className="text-sm font-semibold text-[var(--fg)]">{cs.title}</h3>
                              <p className="mt-1 text-xs text-[var(--fg-muted)]">{cs.description}</p>
                            </div>
                            <CopyPastePad
                              title={cs.title}
                              language="python"
                              code={cs.code}
                              onRun={() => handleRunSample(idx, cs)}
                            />
                            <div className="grid gap-3 sm:grid-cols-2">
                              <div>
                                <label className="mb-1 block text-[11px] font-semibold text-[var(--fg-muted)]">
                                  Dữ liệu vào (stdin)
                                </label>
                                <textarea
                                  rows={2}
                                  value={sampleInputs[idx] ?? cs.sample_stdin ?? ""}
                                  onChange={(e) =>
                                    setSampleInputs((prev) => ({ ...prev, [idx]: e.target.value }))
                                  }
                                  className="glass-textarea font-mono text-xs"
                                />
                              </div>
                              <div>
                                <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[var(--fg-muted)]">
                                  <span>Kết quả chạy</span>
                                  <button
                                    type="button"
                                    onClick={() => handleRunSample(idx, cs)}
                                    className="font-semibold text-[var(--accent)] hover:underline"
                                  >
                                    Chạy thử ngay
                                  </button>
                                </div>
                                <pre className="min-h-[68px] overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--fg)]">
                                  {runRes
                                    ? runRes.error || runRes.stdout || "(Không có kết quả)"
                                    : cs.output || "Nhấn Chạy thử ngay để kiểm tra."}
                                </pre>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* 3. Thực hành (5 mức độ) */}
                  {stage === "practice" && activeEx && (
                    <div className="space-y-4 pt-3">
                      <div className="flex flex-wrap gap-2">
                        {lesson.practice.exercises.map((ex, idx) => (
                          <button
                            key={ex.id}
                            type="button"
                            onClick={() => handleSelectExercise(idx)}
                            className={`min-h-[38px] rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                              idx === activeExIdx
                                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                                : "border-[var(--border-glass)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--accent)]"
                            }`}
                          >
                            Bài {ex.id}
                          </button>
                        ))}
                      </div>

                      <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--surface)] p-5">
                        <span className="font-mono text-[11px] font-semibold text-[var(--signal)]">
                          {activeEx.level}
                        </span>
                        <h3 className="mt-1 text-base font-semibold text-[var(--fg)]">{activeEx.title}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
                          {renderInlineCodeText(activeEx.description)}
                        </p>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                            <div className="text-[11px] font-semibold text-[var(--fg-dim)]">Mẫu đầu vào</div>
                            <pre className="mt-1 font-mono text-xs text-[var(--fg)]">{activeEx.sample_input}</pre>
                          </div>
                          <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                            <div className="text-[11px] font-semibold text-[var(--fg-dim)]">Mẫu đầu ra</div>
                            <pre className="mt-1 font-mono text-xs text-[var(--signal)]">{activeEx.sample_output}</pre>
                          </div>
                        </div>

                        <div className="mt-4">
                          <textarea
                            aria-label="Mã bài tập thực hành"
                            spellCheck={false}
                            rows={9}
                            value={currentExCode}
                            onChange={(e) =>
                              setExCodes((prev) => ({ ...prev, [exKey]: e.target.value }))
                            }
                            onKeyDown={(e) =>
                              handleTabKey(e, currentExCode, (v) =>
                                setExCodes((prev) => ({ ...prev, [exKey]: v })),
                              )
                            }
                            className="glass-textarea font-mono text-[13px] leading-6"
                          />
                        </div>

                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-[var(--fg-muted)]">
                              Dữ liệu thử nghiệm (stdin)
                            </label>
                            <textarea
                              rows={2}
                              value={exCustomInput}
                              onChange={(e) => setExCustomInput(e.target.value)}
                              className="glass-textarea font-mono text-xs"
                            />
                          </div>
                          <div className="flex flex-wrap items-end gap-2">
                            <button type="button" onClick={handleRunExercise} className="btn-glass text-xs">
                              <Play size={14} weight="fill" />
                              <span>Chạy thử</span>
                            </button>
                            <button
                              type="button"
                              onClick={handleGradeExercise}
                              className="btn-glass btn-glass-accent text-xs"
                            >
                              <Flask size={14} />
                              <span>Chấm bài</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowHint((h) => !h)}
                              className="btn-glass text-xs"
                            >
                              <Lightbulb size={14} />
                              <span>{showHint ? "Ẩn gợi ý" : "Gợi ý"}</span>
                            </button>
                          </div>
                        </div>

                        {showHint && (
                          <div className="mt-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-3 text-xs text-[var(--fg)]">
                            {activeEx.hint}
                          </div>
                        )}

                        {exRunResult && (
                          <pre className="mt-3 overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--fg)]">
                            {exRunResult.error || exRunResult.stdout || "(Không có kết quả)"}
                          </pre>
                        )}

                        {exTestResults && (
                          <div className="mt-3 space-y-2">
                            {exTestResults.map((tr, i) => (
                              <div
                                key={i}
                                className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-xs ${
                                  tr.pass
                                    ? "border-[var(--ok)]/40 bg-[var(--ok)]/10"
                                    : "border-[var(--danger)]/40 bg-[var(--danger)]/10"
                                }`}
                              >
                                <div className="space-y-1 font-mono">
                                  <div className="font-sans font-semibold text-[var(--fg)]">
                                    Test #{i + 1}: {tr.pass ? "Đúng" : "Chưa khớp"}
                                  </div>
                                  <div className="text-[var(--fg-muted)]">Mong đợi: {tr.expected}</div>
                                  {!tr.pass && <div className="text-[var(--danger)]">Nhận được: {tr.got}</div>}
                                </div>
                                {tr.pass ? (
                                  <CheckCircle size={18} weight="fill" className="shrink-0 text-[var(--ok)]" />
                                ) : (
                                  <XCircle size={18} weight="fill" className="shrink-0 text-[var(--danger)]" />
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* 4. Kiểm tra */}
                  {stage === "quiz" && (
                    <div className="space-y-6 pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-glass)] bg-[var(--surface)] p-4">
                        <div className="flex items-center gap-2 text-xs text-[var(--fg-muted)]">
                          <Exam size={16} className="text-[var(--accent)]" />
                          <span>
                            Gồm {visibleMcq.length} câu trắc nghiệm, {lesson.exam.true_false_questions.length} câu Đúng/Sai và{" "}
                            {lesson.exam.short_answer_questions.length} câu trả lời ngắn.
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowAllMcq((v) => !v)}
                          className="text-xs font-semibold text-[var(--accent)] hover:underline"
                        >
                          {showAllMcq ? "Thu gọn (8 câu)" : `Hiện đủ ${lesson.exam.mcq_questions.length} câu`}
                        </button>
                      </div>

                      {/* Part 1: MCQ */}
                      <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-[var(--fg)]">Phần 1. Trắc nghiệm 4 lựa chọn</h3>
                        {visibleMcq.map((q, idx) => {
                          const picked = mcqAnswers[idx];
                          const correctIdx = keyEntry?.mcq[idx];
                          return (
                            <div key={q.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                              <div className="text-xs font-semibold text-[var(--fg)]">
                                <span className="mr-1.5 font-mono text-[var(--accent)]">Câu {idx + 1}.</span>
                                {renderInlineCodeText(q.question)}
                              </div>
                              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                {q.options.map((opt, oi) => {
                                  const isPicked = picked === oi;
                                  const isRight = quizSubmitted && oi === correctIdx;
                                  const isWrong = quizSubmitted && isPicked && oi !== correctIdx;
                                  return (
                                    <button
                                      key={oi}
                                      type="button"
                                      disabled={quizSubmitted}
                                      onClick={() => setMcqAnswers((prev) => ({ ...prev, [idx]: oi }))}
                                      className={`flex min-h-[42px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                                        isRight
                                          ? "border-[var(--ok)] bg-[var(--ok)]/15 text-[var(--fg)]"
                                          : isWrong
                                            ? "border-[var(--danger)] bg-[var(--danger)]/15 text-[var(--fg)]"
                                            : isPicked
                                              ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--fg)]"
                                              : "border-[var(--border-glass)] bg-[var(--bg-elevated)] text-[var(--fg-muted)] hover:border-[var(--accent)]"
                                      }`}
                                    >
                                      <span className="font-mono font-bold text-[var(--accent)]">
                                        {String.fromCharCode(65 + oi)}.
                                      </span>
                                      <span>{opt}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Part 2: True / False */}
                      <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-[var(--fg)]">Phần 2. Đúng hoặc Sai</h3>
                        {lesson.exam.true_false_questions.map((tf, qi) => (
                          <div key={tf.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                            <div className="text-xs font-semibold text-[var(--fg)]">
                              {renderInlineCodeText(tf.context || tf.question)}
                            </div>
                            <div className="mt-3 space-y-2">
                              {tf.items.map((item, ii) => {
                                const key = `${qi}_${item.id}`;
                                const val = tfAnswers[key];
                                const rightVal = keyEntry?.tf[qi]?.[ii];
                                return (
                                  <div
                                    key={item.id}
                                    className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-3 sm:flex-row sm:items-center"
                                  >
                                    <span className="text-xs text-[var(--fg-muted)]">
                                      <strong className="mr-1.5 text-[var(--fg)]">{item.id})</strong>
                                      {renderInlineCodeText(item.text)}
                                    </span>
                                    <div className="flex shrink-0 items-center gap-1.5">
                                      {[true, false].map((choice) => {
                                        const picked = val === choice;
                                        const isCorrectChoice = quizSubmitted && rightVal === choice;
                                        return (
                                          <button
                                            key={String(choice)}
                                            type="button"
                                            disabled={quizSubmitted}
                                            onClick={() => setTfAnswers((prev) => ({ ...prev, [key]: choice }))}
                                            className={`min-h-[34px] rounded-full border px-3 text-xs font-semibold ${
                                              isCorrectChoice
                                                ? "border-[var(--ok)] bg-[var(--ok)]/20 text-[var(--ok)]"
                                                : picked
                                                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                                                  : "border-[var(--border-glass)] text-[var(--fg-muted)]"
                                            }`}
                                          >
                                            {choice ? "Đúng" : "Sai"}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Part 3: Short Answer */}
                      <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-[var(--fg)]">Phần 3. Trả lời ngắn</h3>
                        {lesson.exam.short_answer_questions.map((sa, idx) => {
                          const exp = keyEntry?.sa[idx] ?? "";
                          const cur = saAnswers[idx] ?? "";
                          const ok = quizSubmitted && cur.trim().toLowerCase() === exp.trim().toLowerCase();
                          return (
                            <div key={sa.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                              <div className="text-xs font-semibold text-[var(--fg)]">
                                <span className="mr-1.5 font-mono text-[var(--accent)]">Câu {idx + 1}.</span>
                                {renderInlineCodeText(sa.question)}
                              </div>
                              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                                <input
                                  type="text"
                                  disabled={quizSubmitted}
                                  aria-label={`Đáp án ngắn câu ${idx + 1}`}
                                  value={cur}
                                  onChange={(e) => setSaAnswers((prev) => ({ ...prev, [idx]: e.target.value }))}
                                  placeholder="Nhập đáp án ngắn..."
                                  className="glass-input !w-48 font-mono text-xs"
                                />
                                {quizSubmitted && (
                                  <span className={`font-mono text-xs font-semibold ${ok ? "text-[var(--ok)]" : "text-[var(--danger)]"}`}>
                                    Đáp án đúng: {exp}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-raised)] p-4">
                        {quizSubmitted ? (
                          <div className="text-sm font-semibold text-[var(--fg)]">
                            Kết quả: <span className="font-mono text-[var(--accent)]">{quizScore10}/10 điểm</span>
                          </div>
                        ) : (
                          <span className="text-xs text-[var(--fg-muted)]">
                            Hoàn thành bài kiểm tra để lưu điểm và mở khóa tiến độ.
                          </span>
                        )}
                        <div className="flex gap-2">
                          {quizSubmitted && (
                            <button
                              type="button"
                              onClick={() => {
                                setMcqAnswers({});
                                setTfAnswers({});
                                setSaAnswers({});
                                setQuizSubmitted(false);
                                setQuizScore10(null);
                              }}
                              className="btn-glass text-xs"
                            >
                              Làm lại
                            </button>
                          )}
                          {!quizSubmitted && (
                            <button
                              type="button"
                              onClick={handleSubmitQuiz}
                              className="btn-glass btn-glass-accent text-xs"
                            >
                              Nộp bài kiểm tra
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 5. BTVN */}
                  {stage === "homework" && (
                    <div className="space-y-5 pt-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)]">
                        <Notebook size={15} />
                        <span>Bài tập tự luyện mở rộng ({lesson.homework.essay.length} bài)</span>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {lesson.homework.essay.map((hw, idx) => (
                          <button
                            key={hw.id}
                            type="button"
                            onClick={() => {
                              setHwEssayIdx(idx);
                              setHwStdin(
                                hw.sample_input === "(Không có dữ liệu vào)" ? "" : hw.sample_input,
                              );
                              setHwRunResult(null);
                            }}
                            className={`min-h-[38px] rounded-full border px-3.5 text-xs font-semibold ${
                              idx === hwEssayIdx
                                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                                : "border-[var(--border-glass)] bg-[var(--surface)] text-[var(--fg-muted)]"
                            }`}
                          >
                            BTVN {hw.id}
                          </button>
                        ))}
                      </div>

                      {lesson.homework.essay[hwEssayIdx] && (
                        <div className="rounded-2xl border border-[var(--border-glass)] bg-[var(--surface)] p-5">
                          <h3 className="text-base font-semibold text-[var(--fg)]">
                            {lesson.homework.essay[hwEssayIdx].title}
                          </h3>
                          <p className="mt-2 text-sm text-[var(--fg-muted)]">
                            {renderInlineCodeText(lesson.homework.essay[hwEssayIdx].description)}
                          </p>
                          <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                              <div className="text-[11px] text-[var(--fg-dim)]">Mẫu đầu vào</div>
                              <pre className="mt-1 font-mono text-xs text-[var(--fg)]">
                                {lesson.homework.essay[hwEssayIdx].sample_input}
                              </pre>
                            </div>
                            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3">
                              <div className="text-[11px] text-[var(--fg-dim)]">Mẫu đầu ra</div>
                              <pre className="mt-1 font-mono text-xs text-[var(--signal)]">
                                {lesson.homework.essay[hwEssayIdx].sample_output}
                              </pre>
                            </div>
                          </div>

                          <textarea
                            aria-label="Soạn bài tập về nhà"
                            rows={7}
                            value={hwCode}
                            onChange={(e) => setHwCode(e.target.value)}
                            onKeyDown={(e) => handleTabKey(e, hwCode, setHwCode)}
                            placeholder="# Viết lời giải Python của bạn ở đây..."
                            className="glass-textarea mt-4 font-mono text-[13px]"
                          />

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                            <textarea
                              aria-label="Stdin BTVN"
                              rows={2}
                              value={hwStdin}
                              onChange={(e) => setHwStdin(e.target.value)}
                              placeholder="stdin..."
                              className="glass-textarea !w-64 font-mono text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => setHwRunResult(runPythonBrowser(hwCode, hwStdin))}
                              className="btn-glass btn-glass-accent text-xs"
                            >
                              <Play size={14} weight="fill" />
                              <span>Chạy thử</span>
                            </button>
                          </div>

                          {hwRunResult && (
                            <pre className="mt-3 overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--fg)]">
                              {hwRunResult.error || hwRunResult.stdout || "(Không có kết quả)"}
                            </pre>
                          )}

                          <div className="mt-4">
                            <GlassAccordion
                              items={[
                                {
                                  id: "hw-hint",
                                  title: "Xem gợi ý giải bài",
                                  content: <p>{lesson.homework.essay[hwEssayIdx].hint}</p>,
                                },
                              ]}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </LiquidTabs>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

export default PythonCoursePage;
