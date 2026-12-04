import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import confetti from "canvas-confetti";
import { motion, useReducedMotion } from "motion/react";
import {
  Play,
  Pause,
  ArrowsClockwise,
  Keyboard as KeyboardIcon,
  Fire,
  Gauge,
  Target,
  Trophy,
  CheckCircle,
} from "@phosphor-icons/react";
import rawTyping from "../data/typing.json";
import rawPythonTemplates from "../data/python-templates.json";
import { Chips, LiquidTabs } from "../components/pinui";
import { CircularProgressRing, GlassModal } from "../components/sok";
import { addGameScore, getStudentSession } from "../lib/storage";
import { GameLeaderboard } from "./games/GameLeaderboard";
import { QwertyKeyboard } from "./games/QwertyKeyboard";

type TypingCategory = "all" | "vietnamese" | "tech" | "stem" | "english" | "python";
type DurationSec = 30 | 60 | 120;
type TypingPhase = "ready" | "running" | "paused" | "finished";

interface TypingPassage {
  id: string;
  title: string;
  category: Exclude<TypingCategory, "all">;
  text: string;
  isCode?: boolean;
}

interface RawTypingEntry {
  id: string;
  title: string;
  category: string;
  text: string;
}

const PYTHON_TITLES: Record<string, string> = {
  hello: "1. Nhập xuất cơ bản (Python)",
  ifelse: "2. Cấu trúc rẽ nhánh If / Elif",
  loops: "3. Vòng lặp For tính tổng",
  lists: "4. Xử lý danh sách (List)",
  functions: "5. Hàm kiểm tra số nguyên tố",
  turtle_spiral: "6. Đồ họa Rùa xoắn ốc",
  turtle_banner: "7. Chữ chạy Turtle Timer",
};

const PASSAGES: TypingPassage[] = [
  ...(rawTyping as RawTypingEntry[]).map((item) => ({
    id: item.id,
    title: item.title,
    category: item.category as Exclude<TypingCategory, "all">,
    text: item.text.replace(/\r\n/g, "\n").trimEnd(),
    isCode: false,
  })),
  ...Object.entries(rawPythonTemplates as Record<string, string>).map(([key, code]) => ({
    id: `py_${key}`,
    title: PYTHON_TITLES[key] ?? `Python: ${key}`,
    category: "python" as const,
    text: code.replace(/\r\n/g, "\n").trimEnd(),
    isCode: true,
  })),
];

const DURATION_TABS: { id: string; label: string }[] = [
  { id: "30", label: "30 giây" },
  { id: "60", label: "60 giây" },
  { id: "120", label: "120 giây" },
];

export function TypingKingPage() {
  const reducedMotion = useReducedMotion();
  const [category, setCategory] = useState<TypingCategory>("all");
  const [selectedId, setSelectedId] = useState<string>(PASSAGES[0]?.id ?? "");
  const [duration, setDuration] = useState<DurationSec>(60);

  const [phase, setPhase] = useState<TypingPhase>("ready");
  const [typed, setTyped] = useState("");
  const [timeLeft, setTimeLeft] = useState<number>(60);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [isComposing, setIsComposing] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboardKey, setLeaderboardKey] = useState(0);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const savedScoreRef = useRef(false);
  const prevLenRef = useRef(0);

  const categoryChips = useMemo(() => {
    const countOf = (cat: Exclude<TypingCategory, "all">) =>
      PASSAGES.filter((p) => p.category === cat).length;
    return [
      { id: "all", label: "Tất cả", count: PASSAGES.length },
      { id: "vietnamese", label: "Tiếng Việt", count: countOf("vietnamese") },
      { id: "tech", label: "Công nghệ", count: countOf("tech") },
      { id: "stem", label: "Khoa học STEM", count: countOf("stem") },
      { id: "english", label: "Tiếng Anh", count: countOf("english") },
      { id: "python", label: "Mã Python", count: countOf("python") },
    ];
  }, []);

  const filteredPassages = useMemo(
    () => (category === "all" ? PASSAGES : PASSAGES.filter((p) => p.category === category)),
    [category]
  );

  const currentPassage = useMemo(() => {
    return (
      filteredPassages.find((p) => p.id === selectedId) ??
      filteredPassages[0] ??
      PASSAGES[0]
    );
  }, [filteredPassages, selectedId]);

  const targetText = currentPassage?.text ?? "";

  useEffect(() => {
    if (!filteredPassages.some((p) => p.id === selectedId) && filteredPassages[0]) {
      setSelectedId(filteredPassages[0].id);
    }
  }, [filteredPassages, selectedId]);

  const focusInput = useCallback(() => {
    if (phase !== "finished" && phase !== "paused") {
      inputRef.current?.focus();
    }
  }, [phase]);

  const resetSession = useCallback(
    (nextDuration: DurationSec = duration) => {
      setPhase("ready");
      setTyped("");
      setTimeLeft(nextDuration);
      setCombo(0);
      setBestCombo(0);
      setIsComposing(false);
      savedScoreRef.current = false;
      prevLenRef.current = 0;
      window.setTimeout(() => {
        inputRef.current?.focus();
      }, 20);
    },
    [duration]
  );

  const handleCategoryChange = (id: string) => {
    setCategory(id as TypingCategory);
    const nextList = id === "all" ? PASSAGES : PASSAGES.filter((p) => p.category === id);
    if (nextList[0]) {
      setSelectedId(nextList[0].id);
    }
    resetSession(duration);
  };

  const handleDurationChange = (id: string) => {
    const next = Number(id) as DurationSec;
    setDuration(next);
    resetSession(next);
  };

  const handlePassageSelect = (id: string) => {
    setSelectedId(id);
    resetSession(duration);
  };

  const correctChars = useMemo(() => {
    let count = 0;
    const len = Math.min(typed.length, targetText.length);
    for (let i = 0; i < len; i += 1) {
      if (typed[i] === targetText[i]) count += 1;
    }
    return count;
  }, [typed, targetText]);

  const elapsedSeconds = Math.max(0, duration - timeLeft);
  const wpm = useMemo(() => {
    if (elapsedSeconds <= 0) {
      return typed.length > 0 ? Math.round((correctChars / 5) * 60) : 0;
    }
    return Math.round(correctChars / 5 / (elapsedSeconds / 60));
  }, [correctChars, elapsedSeconds, typed.length]);

  const accuracy = useMemo(() => {
    if (typed.length === 0) return 100;
    return Math.max(0, Math.min(100, Math.round((correctChars / typed.length) * 100)));
  }, [correctChars, typed.length]);

  const finalizeGame = useCallback(
    (finalWpm: number, finalAcc: number) => {
      setPhase("finished");
      if (savedScoreRef.current) return;
      savedScoreRef.current = true;
      const session = getStudentSession();
      addGameScore({
        game: "typing",
        player: session.name,
        score: finalWpm,
        metric: `${finalWpm} WPM · ${finalAcc}%`,
        date: new Date().toLocaleDateString("vi-VN"),
      });
      setLeaderboardKey((k) => k + 1);
      if (!reducedMotion && finalAcc >= 90 && finalWpm > 0) {
        try {
          confetti({ particleCount: 70, spread: 65, origin: { y: 0.65 } });
        } catch {
          // ignore confetti errors in headless mode
        }
      }
    },
    [reducedMotion]
  );

  // Countdown tick while running
  useEffect(() => {
    if (phase !== "running" || leaderboardOpen) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, leaderboardOpen]);

  // Finish when timer hits zero
  useEffect(() => {
    if (phase === "running" && timeLeft === 0) {
      finalizeGame(wpm, accuracy);
    }
  }, [phase, timeLeft, wpm, accuracy, finalizeGame]);

  // Auto-scroll active caret inside multi-line code or long text
  useEffect(() => {
    caretRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [typed.length]);

  const applyTypedValue = (nextVal: string, composingNow: boolean) => {
    if (phase === "paused" || phase === "finished") return;
    if (phase === "ready" && nextVal.length > 0) {
      setPhase("running");
    }

    const clamped = nextVal.slice(0, targetText.length);
    setTyped(clamped);

    if (!composingNow) {
      const prevLen = prevLenRef.current;
      if (clamped.length > prevLen) {
        let nextCombo = combo;
        let nextBest = bestCombo;
        for (let i = prevLen; i < clamped.length; i += 1) {
          if (clamped[i] === targetText[i]) {
            nextCombo += 1;
            if (nextCombo > nextBest) nextBest = nextCombo;
          } else {
            nextCombo = 0;
          }
        }
        setCombo(nextCombo);
        setBestCombo(nextBest);
      } else if (clamped.length < prevLen) {
        setCombo(0);
      }
      prevLenRef.current = clamped.length;

      if (clamped.length >= targetText.length && targetText.length > 0) {
        let finalCorrect = 0;
        for (let i = 0; i < targetText.length; i += 1) {
          if (clamped[i] === targetText[i]) finalCorrect += 1;
        }
        const mins = Math.max(elapsedSeconds, 1) / 60;
        const finalWpm = Math.round(finalCorrect / 5 / mins);
        const finalAcc = Math.round((finalCorrect / targetText.length) * 100);
        finalizeGame(finalWpm, finalAcc);
      }
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const composing = Boolean((e.nativeEvent as InputEvent | undefined)?.isComposing) || isComposing;
    applyTypedValue(e.target.value, composing);
  };

  const handleCompositionStart = () => {
    setIsComposing(true);
  };

  const handleCompositionEnd = (e: React.CompositionEvent<HTMLTextAreaElement>) => {
    setIsComposing(false);
    applyTypedValue(e.currentTarget.value, false);
  };

  const handleTextareaKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      if (phase === "paused" || phase === "finished") return;
      const upcoming = targetText.slice(typed.length);
      const insertText = upcoming.startsWith("\t") ? "\t" : "    ";
      applyTypedValue(typed + insertText, false);
    } else if (e.key === "Escape" && phase === "running") {
      e.preventDefault();
      setPhase("paused");
    }
  };

  const togglePause = () => {
    if (phase === "running") {
      setPhase("paused");
    } else if (phase === "paused") {
      setPhase("running");
      window.setTimeout(() => inputRef.current?.focus(), 20);
    } else if (phase === "ready") {
      setPhase("running");
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  };

  const nextChar = typed.length < targetText.length ? targetText[typed.length] : undefined;

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 pt-28 pb-24 md:px-6">
      {/* Header */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold tracking-wider text-[var(--accent)] uppercase">
            Luyện tốc độ & chuẩn ngón tay
          </p>
          <h1 className="font-display-serif text-3xl font-semibold text-[var(--fg)] md:text-4xl">
            Vua bàn phím
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--fg-muted)]">
            Hỗ trợ gõ tiếng Việt có dấu (IME) và luyện gõ mã nguồn Python với bàn phím hướng dẫn từng ngón.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {phase !== "finished" && (
            <button
              type="button"
              onClick={togglePause}
              className="btn-icon-only"
              aria-label={phase === "running" ? "Tạm dừng" : "Bắt đầu hoặc tiếp tục"}
            >
              {phase === "running" ? (
                <Pause size={18} weight="fill" aria-hidden="true" />
              ) : (
                <Play size={18} weight="fill" aria-hidden="true" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => resetSession(duration)}
            className="btn-icon-only"
            aria-label="Chơi lại"
          >
            <ArrowsClockwise size={18} weight="bold" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setLeaderboardOpen(true)}
            className="btn-icon-only"
            aria-label="Bảng xếp hạng"
          >
            <Trophy size={18} weight="duotone" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Controls Strip: Category + Passage + Duration */}
      <section className="liquid-glass mb-5 rounded-[var(--radius-lg)] p-4 md:p-5">
        <div className="flex flex-col gap-4">
          <Chips
            items={categoryChips}
            value={category}
            onChange={handleCategoryChange}
            ariaLabel="Danh mục bài gõ"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
            <div className="flex min-w-[240px] flex-1 items-center gap-3">
              <label
                htmlFor="typing-passage-select"
                className="shrink-0 text-xs font-semibold text-[var(--fg-muted)]"
              >
                Bài gõ
              </label>
              <select
                id="typing-passage-select"
                value={currentPassage?.id ?? ""}
                onChange={(e) => handlePassageSelect(e.target.value)}
                className="glass-select max-w-md text-sm"
              >
                {filteredPassages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <LiquidTabs
              tabs={DURATION_TABS}
              activeId={String(duration)}
              onChange={handleDurationChange}
            />
          </div>
        </div>
      </section>

      {/* Live Metrics Bar */}
      <section aria-label="Chỉ số trực tiếp" className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="liquid-glass flex items-center gap-3 rounded-2xl p-3.5">
          <CircularProgressRing
            value={timeLeft}
            max={duration}
            size={54}
            strokeWidth={5}
            label={`${timeLeft}s`}
          />
          <div>
            <p className="text-xs text-[var(--fg-muted)]">Còn lại</p>
            <p className="tabular-nums text-base font-bold text-[var(--fg)]">{timeLeft} giây</p>
          </div>
        </div>

        <div className="liquid-glass flex items-center gap-3 rounded-2xl p-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Gauge size={22} weight="duotone" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs text-[var(--fg-muted)]">Tốc độ</p>
            <p className="tabular-nums text-xl font-bold text-[var(--fg)]">{wpm} WPM</p>
          </div>
        </div>

        <div className="liquid-glass flex items-center gap-3 rounded-2xl p-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--signal-soft)] text-[var(--signal)]">
            <Target size={22} weight="duotone" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs text-[var(--fg-muted)]">Chính xác</p>
            <p className="tabular-nums text-xl font-bold text-[var(--fg)]">{accuracy}%</p>
          </div>
        </div>

        <div className="liquid-glass flex items-center gap-3 rounded-2xl p-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Fire size={22} weight="duotone" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs text-[var(--fg-muted)]">Combo</p>
            <p className="tabular-nums text-xl font-bold text-[var(--fg)]">
              {combo} <span className="text-xs font-medium text-[var(--fg-muted)]">/ {bestCombo}</span>
            </p>
          </div>
        </div>
      </section>

      {/* Typing Stage OR Result Card */}
      {phase !== "finished" ? (
        <div className="space-y-5">
          <section
            onClick={focusInput}
            className="glass-tray relative cursor-text"
            aria-label="Khu vực gõ văn bản"
          >
            <div className="glass-core relative p-5 md:p-6">
              {/* Hidden focused textarea supporting IME + Enter + Tab */}
              <textarea
                ref={inputRef}
                value={typed}
                onChange={handleInputChange}
                onCompositionStart={handleCompositionStart}
                onCompositionEnd={handleCompositionEnd}
                onKeyDown={handleTextareaKeyDown}
                aria-label="Nhập nội dung bài gõ"
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                className="sr-only"
              />

              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fg-muted)]">
                  <KeyboardIcon size={16} weight="duotone" className="text-[var(--accent)]" aria-hidden="true" />
                  <span>{currentPassage?.title}</span>
                </div>
                <span className="tabular-nums text-xs text-[var(--fg-dim)]">
                  {typed.length}/{targetText.length} ký tự
                </span>
              </div>

              {phase === "paused" ? (
                <div className="flex min-h-[160px] flex-col items-center justify-center gap-3 text-center">
                  <p className="text-base font-bold text-[var(--fg)]">Đang tạm dừng</p>
                  <button
                    type="button"
                    onClick={togglePause}
                    className="btn-glass btn-glass-accent"
                  >
                    <Play size={16} weight="fill" aria-hidden="true" />
                    <span>Tiếp tục</span>
                  </button>
                </div>
              ) : (
                <div
                  className={`max-h-[240px] overflow-y-auto leading-relaxed select-none ${
                    currentPassage?.isCode
                      ? "font-mono text-sm whitespace-pre-wrap md:text-base"
                      : "text-lg tracking-wide whitespace-pre-wrap md:text-xl"
                  }`}
                >
                  {targetText.split("").map((ch, idx) => {
                    const isTyped = idx < typed.length;
                    const isCaret = idx === typed.length;
                    const isMatch = isTyped && typed[idx] === ch;
                    const isNewline = ch === "\n";

                    let charClass = "text-[var(--fg-dim)]";
                    if (isTyped) {
                      charClass = isMatch
                        ? "text-[var(--ok)]"
                        : "rounded bg-[var(--danger)]/20 text-[var(--danger)] underline decoration-[var(--danger)]";
                    } else if (isCaret) {
                      charClass =
                        "rounded bg-[var(--accent-soft)] text-[var(--fg)] underline decoration-2 decoration-[var(--accent)]";
                    }

                    return (
                      <span
                        key={idx}
                        ref={isCaret ? caretRef : undefined}
                        className={charClass}
                      >
                        {isNewline ? "↵\n" : ch}
                      </span>
                    );
                  })}
                </div>
              )}

              {phase === "ready" && (
                <p className="mt-3 text-xs text-[var(--fg-muted)]">
                  Nhấn vào khung chữ và gõ phím đầu tiên để bắt đầu tính giờ.
                </p>
              )}
            </div>
          </section>

          <QwertyKeyboard nextChar={nextChar} />
        </div>
      ) : (
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid gap-6 lg:grid-cols-12"
        >
          <section className="glass-tray lg:col-span-7">
            <div className="glass-core space-y-6 p-5 md:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
                <div className="flex items-start gap-3">
                  <CheckCircle
                    size={32}
                    weight="duotone"
                    className="mt-1 shrink-0 text-[var(--ok)]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-xs font-semibold tracking-wider text-[var(--accent)] uppercase">
                      Hoàn thành bài gõ
                    </p>
                    <h2 className="font-display-serif mt-0.5 text-2xl font-semibold text-[var(--fg)]">
                      {currentPassage?.title}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => resetSession(duration)}
                  className="btn-glass btn-glass-accent"
                >
                  <ArrowsClockwise size={16} weight="bold" aria-hidden="true" />
                  <span>Gõ lại</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-xs text-[var(--fg-muted)]">Tốc độ</p>
                  <p className="tabular-nums mt-1 text-2xl font-bold text-[var(--accent)]">
                    {wpm} WPM
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-xs text-[var(--fg-muted)]">Chính xác</p>
                  <p className="tabular-nums mt-1 text-2xl font-bold text-[var(--signal)]">
                    {accuracy}%
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <p className="text-xs text-[var(--fg-muted)]">Combo cao nhất</p>
                  <p className="tabular-nums mt-1 text-2xl font-bold text-[var(--fg)]">
                    {bestCombo}
                  </p>
                </div>
              </div>

              <p className="text-sm text-[var(--fg-muted)]">
                Đã gõ đúng <strong className="text-[var(--fg)]">{correctChars}</strong> trên tổng{" "}
                <strong className="text-[var(--fg)]">{typed.length}</strong> ký tự trong{" "}
                <strong className="text-[var(--fg)]">{Math.max(elapsedSeconds, 1)} giây</strong>. Kết quả đã được lưu vào bảng xếp hạng.
              </p>
            </div>
          </section>

          <div className="lg:col-span-5">
            <GameLeaderboard
              game="typing"
              title="Bảng vàng Vua bàn phím"
              refreshKey={leaderboardKey}
            />
          </div>
        </motion.div>
      )}

      {/* Leaderboard Modal */}
      <GlassModal
        open={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        title="Bảng vàng Vua bàn phím"
      >
        <GameLeaderboard
          game="typing"
          title="Top 10 tốc độ gõ"
          refreshKey={leaderboardKey}
        />
      </GlassModal>
    </main>
  );
}

export default TypingKingPage;
