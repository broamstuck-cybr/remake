import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  Play,
  Pause,
  ArrowsClockwise,
  ShieldCheck,
  Percent,
  UsersThree,
  Lightbulb,
  HandCoins,
  CheckCircle,
  XCircle,
  Trophy,
  ArrowRight,
  Clock,
} from "@phosphor-icons/react";
import { Chips, LiquidTabs } from "../../components/pinui";
import {
  CircularProgressRing,
  FourStateBoundary,
  GlassModal,
} from "../../components/sok";
import { addGameScore, getStudentSession } from "../../lib/storage";
import { GameLeaderboard } from "./GameLeaderboard";
import {
  OPTION_KEYS,
  PRIZE_LADDERS,
  buildRampingDeck,
  formatPrize,
  shuffleArray,
  type OptionKey,
  type QuizArenaConfig,
  type QuizModeCount,
  type QuizQuestion,
} from "./quizTypes";

type Phase = "lobby" | "playing" | "revealed" | "finished";
type FinishReason = "won" | "wrong" | "timeout" | "walkaway";

interface AnsweredRecord {
  question: QuizQuestion;
  chosen: OptionKey | null;
  isCorrect: boolean;
}

const QUESTION_SECONDS = 45;

const MODE_TABS: { id: string; label: string }[] = [
  { id: "5", label: "5 câu" },
  { id: "10", label: "10 câu" },
  { id: "15", label: "15 câu" },
];

function computeAudiencePoll(
  correct: OptionKey,
  eliminated: Set<OptionKey>,
  level: number
): Record<OptionKey, number> {
  const active = OPTION_KEYS.filter((k) => !eliminated.has(k));
  const baseCorrect =
    level <= 1 ? 62 + Math.random() * 16 : level === 2 ? 48 + Math.random() * 18 : 38 + Math.random() * 18;
  const correctPct = Math.min(86, Math.round(baseCorrect));
  const remaining = 100 - correctPct;
  const others = active.filter((k) => k !== correct);
  const rawWeights = others.map(() => 0.35 + Math.random());
  const weightSum = rawWeights.reduce((acc, w) => acc + w, 0) || 1;

  const result: Record<OptionKey, number> = { A: 0, B: 0, C: 0, D: 0 };
  let allocated = 0;
  others.forEach((key, idx) => {
    const share =
      idx === others.length - 1
        ? remaining - allocated
        : Math.round((rawWeights[idx] / weightSum) * remaining);
    result[key] = Math.max(0, share);
    allocated += result[key];
  });
  result[correct] = Math.max(0, 100 - allocated);
  return result;
}

export function QuizArenaEngine({ config }: { config: QuizArenaConfig }) {
  const reducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("lobby");
  const [modeCount, setModeCount] = useState<QuizModeCount>(10);
  const [primaryFilter, setPrimaryFilter] = useState<string>(config.primaryFilters[0]?.id ?? "all");
  const [secondaryFilter, setSecondaryFilter] = useState<string>(
    config.secondaryOptions?.[0]?.id ?? "all"
  );

  const [deck, setDeck] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(QUESTION_SECONDS);
  const [isPaused, setIsPaused] = useState(false);

  const [selectedOption, setSelectedOption] = useState<OptionKey | null>(null);
  const [eliminated, setEliminated] = useState<Set<OptionKey>>(new Set());
  const [hintShown, setHintShown] = useState(false);

  const [used5050, setUsed5050] = useState(false);
  const [usedAudience, setUsedAudience] = useState(false);
  const [usedAdvisor, setUsedAdvisor] = useState(false);

  const [audiencePoll, setAudiencePoll] = useState<Record<OptionKey, number> | null>(null);
  const [audienceOpen, setAudienceOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboardKey, setLeaderboardKey] = useState(0);

  const [history, setHistory] = useState<AnsweredRecord[]>([]);
  const [finishReason, setFinishReason] = useState<FinishReason>("won");
  const [finalPrize, setFinalPrize] = useState(0);
  const savedScoreRef = useRef(false);

  const filteredPool = useMemo(
    () => config.questions.filter((q) => config.filterQuestion(q, primaryFilter, secondaryFilter)),
    [config, primaryFilter, secondaryFilter]
  );

  const activeLadder = useMemo(() => {
    const targetLen = deck.length > 0 ? deck.length : modeCount;
    const base = PRIZE_LADDERS[modeCount];
    if (targetLen >= base.length) return base;
    return base.slice(0, targetLen);
  }, [deck.length, modeCount]);

  const currentQuestion = deck[currentIndex] ?? null;

  const safePrizeSoFar = useMemo(() => {
    let safe = 0;
    for (let i = 0; i < currentIndex; i += 1) {
      if (activeLadder[i]?.milestone) {
        safe = activeLadder[i].amount;
      }
    }
    return safe;
  }, [activeLadder, currentIndex]);

  const currentEarnedPrize = useMemo(() => {
    if (currentIndex <= 0) return 0;
    return activeLadder[currentIndex - 1]?.amount ?? 0;
  }, [activeLadder, currentIndex]);

  const triggerConfetti = useCallback(
    (isBigWin: boolean) => {
      if (reducedMotion) return;
      try {
        confetti({
          particleCount: isBigWin ? 90 : 45,
          spread: isBigWin ? 78 : 55,
          origin: { y: 0.65 },
        });
      } catch {
        // ignore confetti canvas failure in headless environments
      }
    },
    [reducedMotion]
  );

  const persistGameScore = useCallback(
    (prize: number, correctCount: number, totalCount: number) => {
      if (savedScoreRef.current) return;
      savedScoreRef.current = true;
      const session = getStudentSession();
      addGameScore({
        game: config.game,
        player: session.name,
        score: prize,
        metric: `${correctCount}/${totalCount} câu · ${formatPrize(prize)}`,
        date: new Date().toLocaleDateString("vi-VN"),
      });
      setLeaderboardKey((k) => k + 1);
    },
    [config.game]
  );

  const startNewGame = useCallback(() => {
    if (filteredPool.length === 0) return;
    const built = buildRampingDeck(filteredPool, modeCount);
    setDeck(built);
    setCurrentIndex(0);
    setTimeLeft(QUESTION_SECONDS);
    setIsPaused(false);
    setSelectedOption(null);
    setEliminated(new Set());
    setHintShown(false);
    setUsed5050(false);
    setUsedAudience(false);
    setUsedAdvisor(false);
    setAudiencePoll(null);
    setAudienceOpen(false);
    setHistory([]);
    setFinalPrize(0);
    savedScoreRef.current = false;
    setPhase("playing");
  }, [filteredPool, modeCount]);

  const finishRound = useCallback(
    (reason: FinishReason, prize: number, records: AnsweredRecord[]) => {
      setFinishReason(reason);
      setFinalPrize(prize);
      setPhase("finished");
      setIsPaused(false);
      const correctCount = records.filter((r) => r.isCorrect).length;
      persistGameScore(prize, correctCount, deck.length);
      if (reason === "won") {
        triggerConfetti(true);
      }
    },
    [deck.length, persistGameScore, triggerConfetti]
  );

  useEffect(() => {
    if (phase !== "playing" || isPaused || audienceOpen || leaderboardOpen) return;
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
  }, [phase, isPaused, audienceOpen, leaderboardOpen]);

  useEffect(() => {
    if (phase === "playing" && timeLeft === 0 && currentQuestion) {
      const nextHistory = [
        ...history,
        { question: currentQuestion, chosen: null, isCorrect: false },
      ];
      setHistory(nextHistory);
      finishRound("timeout", safePrizeSoFar, nextHistory);
    }
  }, [phase, timeLeft, currentQuestion, history, safePrizeSoFar, finishRound]);

  const handleSelectOption = useCallback(
    (opt: OptionKey) => {
      if (phase !== "playing" || isPaused || !currentQuestion || eliminated.has(opt)) return;
      setSelectedOption(opt);
      const isCorrect = opt === currentQuestion.answer;
      const nextHistory = [...history, { question: currentQuestion, chosen: opt, isCorrect }];
      setHistory(nextHistory);
      setPhase("revealed");

      if (isCorrect) {
        const rung = activeLadder[currentIndex];
        if (rung?.milestone || currentIndex === deck.length - 1) {
          triggerConfetti(currentIndex === deck.length - 1);
        }
      }
    },
    [phase, isPaused, currentQuestion, eliminated, history, activeLadder, currentIndex, deck.length, triggerConfetti]
  );

  const handleAdvance = useCallback(() => {
    if (phase !== "revealed" || !currentQuestion) return;
    const last = history[history.length - 1];
    if (!last?.isCorrect) {
      finishRound("wrong", safePrizeSoFar, history);
      return;
    }
    const isLast = currentIndex >= deck.length - 1;
    if (isLast) {
      const topPrize = activeLadder[deck.length - 1]?.amount ?? 0;
      finishRound("won", topPrize, history);
      return;
    }
    setCurrentIndex((i) => i + 1);
    setTimeLeft(QUESTION_SECONDS);
    setSelectedOption(null);
    setEliminated(new Set());
    setHintShown(false);
    setAudiencePoll(null);
    setPhase("playing");
  }, [phase, currentQuestion, history, currentIndex, deck.length, activeLadder, finishRound, safePrizeSoFar]);

  const handleWalkAway = useCallback(() => {
    if (phase !== "playing" || currentIndex === 0) return;
    finishRound("walkaway", currentEarnedPrize, history);
  }, [phase, currentIndex, currentEarnedPrize, history, finishRound]);

  const handleLifeline5050 = () => {
    if (phase !== "playing" || isPaused || used5050 || !currentQuestion) return;
    const wrongKeys = shuffleArray(OPTION_KEYS.filter((k) => k !== currentQuestion.answer)).slice(0, 2);
    setEliminated(new Set(wrongKeys));
    setUsed5050(true);
  };

  const handleLifelineAudience = () => {
    if (phase !== "playing" || isPaused || usedAudience || !currentQuestion) return;
    const poll = computeAudiencePoll(currentQuestion.answer, eliminated, currentQuestion.level);
    setAudiencePoll(poll);
    setUsedAudience(true);
    setAudienceOpen(true);
  };

  const handleLifelineAdvisor = () => {
    if (phase !== "playing" || isPaused || usedAdvisor || !currentQuestion) return;
    setHintShown(true);
    setUsedAdvisor(true);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (audienceOpen || leaderboardOpen) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (phase === "playing") {
        if (e.key === "p" || e.key === "P") {
          e.preventDefault();
          setIsPaused((v) => !v);
          return;
        }
        if (isPaused) return;
        const map: Record<string, OptionKey> = {
          "1": "A",
          "2": "B",
          "3": "C",
          "4": "D",
          a: "A",
          A: "A",
          b: "B",
          B: "B",
          c: "C",
          C: "C",
          d: "D",
          D: "D",
        };
        const chosen = map[e.key];
        if (chosen) {
          e.preventDefault();
          handleSelectOption(chosen);
        }
      } else if (phase === "revealed" && e.key === "Enter") {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, isPaused, audienceOpen, leaderboardOpen, handleSelectOption, handleAdvance]);

  const timerUrgent = timeLeft <= 8;

  const finishHeadline: Record<FinishReason, string> = {
    won: "Chinh phục đỉnh cao",
    walkaway: "Dừng cuộc chơi an toàn",
    wrong: "Dừng bước tại mốc an toàn",
    timeout: "Hết thời gian suy nghĩ",
  };

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 pt-28 pb-24 md:px-6">
      {/* Header Bar */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-1 text-xs font-semibold tracking-wider text-[var(--accent)] uppercase">
            Đấu trường tri thức
          </p>
          <h1 className="font-display-serif text-3xl font-semibold text-[var(--fg)] md:text-4xl">
            {config.title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--fg-muted)]">{config.subtitle}</p>
        </div>

        <div className="flex items-center gap-2.5">
          {(phase === "playing" || phase === "revealed") && (
            <>
              <button
                type="button"
                onClick={() => setIsPaused((v) => !v)}
                className="btn-icon-only"
                aria-label={isPaused ? "Tiếp tục" : "Tạm dừng"}
              >
                {isPaused ? (
                  <Play size={18} weight="fill" aria-hidden="true" />
                ) : (
                  <Pause size={18} weight="fill" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={startNewGame}
                className="btn-icon-only"
                aria-label="Chơi lại"
              >
                <ArrowsClockwise size={18} weight="bold" aria-hidden="true" />
              </button>
            </>
          )}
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

      {/* Lobby View */}
      {phase === "lobby" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="glass-tray lg:col-span-7">
            <div className="glass-core space-y-6 p-5 md:p-7">
              <div>
                <h2 className="mb-2 text-sm font-semibold text-[var(--fg)]">Số câu hỏi</h2>
                <LiquidTabs
                  tabs={MODE_TABS}
                  activeId={String(modeCount)}
                  onChange={(id) => setModeCount(Number(id) as QuizModeCount)}
                />
              </div>

              <div>
                <h2 className="mb-2 text-sm font-semibold text-[var(--fg)]">Phạm vi kiến thức</h2>
                <Chips
                  items={config.primaryFilters}
                  value={primaryFilter}
                  onChange={setPrimaryFilter}
                  ariaLabel="Chọn phạm vi câu hỏi"
                />
              </div>

              {config.secondaryOptions && config.secondaryLabel && (
                <div>
                  <label
                    htmlFor="arena-secondary-filter"
                    className="mb-2 block text-sm font-semibold text-[var(--fg)]"
                  >
                    {config.secondaryLabel}
                  </label>
                  <select
                    id="arena-secondary-filter"
                    value={secondaryFilter}
                    onChange={(e) => setSecondaryFilter(e.target.value)}
                    className="glass-select max-w-xs"
                  >
                    {config.secondaryOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <FourStateBoundary
                empty={filteredPool.length === 0}
                emptyTitle="Chưa có câu hỏi phù hợp. Hãy đổi bộ lọc."
              >
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
                  <div className="space-y-0.5 text-sm">
                    <p className="font-semibold text-[var(--fg)]">
                      Sẵn sàng {Math.min(modeCount, filteredPool.length)} câu hỏi tăng dần độ khó
                    </p>
                    <p className="text-xs text-[var(--fg-muted)]">
                      Nguồn dữ liệu phù hợp: {filteredPool.length} câu · 45 giây mỗi câu · 3 quyền trợ giúp
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startNewGame}
                    className="btn-glass btn-glass-accent"
                  >
                    <Play size={16} weight="fill" aria-hidden="true" />
                    <span>Bắt đầu</span>
                  </button>
                </div>
              </FourStateBoundary>
            </div>
          </section>

          <div className="lg:col-span-5">
            <GameLeaderboard
              game={config.game}
              title={config.leaderboardTitle}
              refreshKey={leaderboardKey}
            />
          </div>
        </div>
      )}

      {/* Active Game / Reveal View */}
      {(phase === "playing" || phase === "revealed") && currentQuestion && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Main Stage */}
          <section className="space-y-4 lg:col-span-8">
            {/* Top Status & Lifelines */}
            <div className="liquid-glass rounded-[var(--radius-lg)] p-4 md:p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div
                    className={`rounded-full p-0.5 ${
                      timerUrgent ? "ring-2 ring-[var(--danger)]" : ""
                    }`}
                  >
                    <CircularProgressRing
                      value={timeLeft}
                      max={QUESTION_SECONDS}
                      size={60}
                      strokeWidth={5}
                      label={`${timeLeft}s`}
                    />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="tabular-nums rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent)]">
                        Câu {currentIndex + 1}/{deck.length}
                      </span>
                      <span className="rounded-full border border-[var(--border-glass)] px-2.5 py-0.5 text-xs font-medium text-[var(--fg-muted)]">
                        Lớp {currentQuestion.grade} · Mức {currentQuestion.level}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--fg-muted)]">{currentQuestion.topic}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleLifeline5050}
                    disabled={used5050 || phase !== "playing" || isPaused}
                    className="btn-glass px-3.5 text-xs disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Trợ giúp 50:50"
                  >
                    <Percent size={15} weight="bold" aria-hidden="true" />
                    <span>50:50</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLifelineAudience}
                    disabled={usedAudience || phase !== "playing" || isPaused}
                    className="btn-glass px-3.5 text-xs disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Hỏi ý kiến khán giả"
                  >
                    <UsersThree size={15} weight="duotone" aria-hidden="true" />
                    <span>Khán giả</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLifelineAdvisor}
                    disabled={usedAdvisor || phase !== "playing" || isPaused}
                    className="btn-glass px-3.5 text-xs disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label={`Hỏi ${config.advisorName}`}
                  >
                    <Lightbulb size={15} weight="duotone" aria-hidden="true" />
                    <span>{config.advisorName}</span>
                  </button>
                  {currentIndex > 0 && phase === "playing" && (
                    <button
                      type="button"
                      onClick={handleWalkAway}
                      className="btn-glass border-[var(--accent)] px-3.5 text-xs text-[var(--accent)]"
                    >
                      <HandCoins size={15} weight="duotone" aria-hidden="true" />
                      <span>Nhận thưởng</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Question & Options Stage */}
            <div className="glass-tray relative">
              <div className="glass-core relative min-h-[340px] p-5 md:p-7">
                {isPaused ? (
                  <div className="flex min-h-[280px] flex-col items-center justify-center gap-4 text-center">
                    <Clock size={40} weight="duotone" className="text-[var(--accent)]" aria-hidden="true" />
                    <p className="text-lg font-bold text-[var(--fg)]">Đang tạm dừng</p>
                    <p className="text-sm text-[var(--fg-muted)]">
                      Đồng hồ đang giữ nguyên ở {timeLeft} giây.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsPaused(false)}
                      className="btn-glass btn-glass-accent"
                    >
                      <Play size={16} weight="fill" aria-hidden="true" />
                      <span>Tiếp tục</span>
                    </button>
                  </div>
                ) : (
                  <>
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={currentQuestion.id}
                        initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
                        transition={{ duration: 0.2 }}
                      >
                        <h2 className="text-lg leading-relaxed font-semibold text-[var(--fg)] md:text-xl">
                          {currentQuestion.question}
                        </h2>

                        {hintShown && (
                          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[var(--accent)] bg-[var(--accent-soft)] p-3.5 text-sm text-[var(--fg)]">
                            <Lightbulb
                              size={20}
                              weight="duotone"
                              className="mt-0.5 shrink-0 text-[var(--accent)]"
                              aria-hidden="true"
                            />
                            <div>
                              <p className="text-xs font-bold tracking-wide text-[var(--accent)] uppercase">
                                {config.advisorName} gợi ý
                              </p>
                              <p className="mt-0.5 leading-relaxed">{currentQuestion.advisorHint}</p>
                            </div>
                          </div>
                        )}

                        <div className="mt-6 grid gap-3 sm:grid-cols-2">
                          {OPTION_KEYS.map((key) => {
                            const isEliminated = eliminated.has(key);
                            const isSelected = selectedOption === key;
                            const isCorrect = currentQuestion.answer === key;

                            let stateClass =
                              "border-[var(--border-glass)] bg-[var(--surface)] hover:border-[var(--accent)]";
                            if (isEliminated) {
                              stateClass =
                                "border-[var(--border)] bg-[var(--surface)] opacity-30 cursor-not-allowed";
                            } else if (phase === "revealed") {
                              if (isCorrect) {
                                stateClass = "border-[var(--ok)] bg-[var(--ok)]/15 text-[var(--fg)]";
                              } else if (isSelected) {
                                stateClass =
                                  "border-[var(--danger)] bg-[var(--danger)]/15 text-[var(--fg)]";
                              } else {
                                stateClass = "border-[var(--border)] bg-[var(--surface)] opacity-60";
                              }
                            }

                            return (
                              <motion.button
                                key={key}
                                type="button"
                                disabled={isEliminated || phase !== "playing"}
                                onClick={() => handleSelectOption(key)}
                                whileTap={
                                  reducedMotion || isEliminated || phase !== "playing"
                                    ? undefined
                                    : { scale: 0.985 }
                                }
                                className={`flex min-h-[56px] items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-colors ${stateClass}`}
                              >
                                <div className="flex items-start gap-3">
                                  <span
                                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                      phase === "revealed" && isCorrect
                                        ? "bg-[var(--ok)] text-[var(--accent-ink)]"
                                        : phase === "revealed" && isSelected && !isCorrect
                                          ? "bg-[var(--danger)] text-[var(--accent-ink)]"
                                          : "bg-[var(--surface-raised)] text-[var(--accent)]"
                                    }`}
                                  >
                                    {key}
                                  </span>
                                  <span className="text-sm leading-snug font-medium text-[var(--fg)] md:text-base">
                                    {isEliminated ? "Đã loại" : currentQuestion.options[key]}
                                  </span>
                                </div>
                                {phase === "revealed" && isCorrect && (
                                  <CheckCircle
                                    size={20}
                                    weight="fill"
                                    className="shrink-0 text-[var(--ok)]"
                                    aria-hidden="true"
                                  />
                                )}
                                {phase === "revealed" && isSelected && !isCorrect && (
                                  <XCircle
                                    size={20}
                                    weight="fill"
                                    className="shrink-0 text-[var(--danger)]"
                                    aria-hidden="true"
                                  />
                                )}
                              </motion.button>
                            );
                          })}
                        </div>
                      </motion.div>
                    </AnimatePresence>

                    {/* Explanation & Next Action after Reveal */}
                    {phase === "revealed" && (
                      <motion.div
                        initial={reducedMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-6 rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-raised)] p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs font-bold uppercase ${
                                selectedOption === currentQuestion.answer
                                  ? "text-[var(--ok)]"
                                  : "text-[var(--danger)]"
                              }`}
                            >
                              {selectedOption === currentQuestion.answer
                                ? `Chính xác · ${formatPrize(activeLadder[currentIndex]?.amount ?? 0)}`
                                : `Chưa chính xác · Đáp án đúng: ${currentQuestion.answer}`}
                            </p>
                            <p className="mt-1.5 text-sm leading-relaxed text-[var(--fg-muted)]">
                              {currentQuestion.explanation}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleAdvance}
                            className="btn-glass btn-glass-accent shrink-0"
                          >
                            <span>
                              {selectedOption === currentQuestion.answer &&
                              currentIndex < deck.length - 1
                                ? "Câu tiếp"
                                : "Xem kết quả"}
                            </span>
                            <ArrowRight size={16} weight="bold" aria-hidden="true" />
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </>
                )}
              </div>
            </div>
          </section>

          {/* Prize Ladder Sidebar */}
          <aside aria-label="Thang tiền thưởng" className="glass-tray lg:col-span-4">
            <div className="glass-core p-4">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--fg)]">Thang điểm thưởng</h2>
                <span className="tabular-nums text-xs font-semibold text-[var(--signal)]">
                  An toàn: {formatPrize(safePrizeSoFar)}
                </span>
              </div>
              <ol className="flex flex-col-reverse gap-1.5">
                {activeLadder.map((rung, idx) => {
                  const isCurrent = idx === currentIndex;
                  const isPassed = idx < currentIndex;
                  return (
                    <li
                      key={idx}
                      className={`flex items-center justify-between rounded-xl border px-3 py-1.5 text-xs transition-colors ${
                        isCurrent
                          ? "border-[var(--accent)] bg-[var(--accent)] font-bold text-[var(--accent-ink)]"
                          : isPassed
                            ? "border-[var(--ok)]/40 bg-[var(--ok)]/10 font-semibold text-[var(--ok)]"
                            : rung.milestone
                              ? "border-[var(--accent)]/40 bg-[var(--accent-soft)] font-semibold text-[var(--fg)]"
                              : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
                      }`}
                    >
                      <span className="tabular-nums flex items-center gap-2">
                        <span className="inline-block w-5 text-right">{idx + 1}.</span>
                        {rung.milestone && (
                          <ShieldCheck
                            size={14}
                            weight="fill"
                            aria-label="Mốc an toàn"
                          />
                        )}
                      </span>
                      <span className="tabular-nums">{formatPrize(rung.amount)}</span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </aside>
        </div>
      )}

      {/* Finished Summary View */}
      {phase === "finished" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="glass-tray lg:col-span-7">
            <div className="glass-core space-y-6 p-5 md:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-5">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-[var(--accent)] uppercase">
                    Tổng kết lượt chơi
                  </p>
                  <h2 className="font-display-serif mt-1 text-2xl font-semibold text-[var(--fg)] md:text-3xl">
                    {finishHeadline[finishReason]}
                  </h2>
                  <p className="tabular-nums mt-2 text-2xl font-bold text-[var(--signal)]">
                    {formatPrize(finalPrize)}
                  </p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={startNewGame}
                    className="btn-glass btn-glass-accent"
                  >
                    <ArrowsClockwise size={16} weight="bold" aria-hidden="true" />
                    <span>Chơi lại</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhase("lobby")}
                    className="btn-glass"
                  >
                    <span>Đổi chế độ</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
                  <p className="text-xs text-[var(--fg-muted)]">Trả lời đúng</p>
                  <p className="tabular-nums mt-1 text-lg font-bold text-[var(--fg)]">
                    {history.filter((h) => h.isCorrect).length}/{deck.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
                  <p className="text-xs text-[var(--fg-muted)]">Mốc an toàn</p>
                  <p className="tabular-nums mt-1 text-lg font-bold text-[var(--accent)]">
                    {formatPrize(safePrizeSoFar)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3">
                  <p className="text-xs text-[var(--fg-muted)]">Trợ giúp đã dùng</p>
                  <p className="tabular-nums mt-1 text-lg font-bold text-[var(--fg)]">
                    {[used5050, usedAudience, usedAdvisor].filter(Boolean).length}/3
                  </p>
                </div>
              </div>

              <div>
                <h3 className="mb-3 text-sm font-bold text-[var(--fg)]">Xem lại lời giải</h3>
                <div className="max-h-[380px] space-y-3 overflow-y-auto pr-1">
                  {history.map((item, idx) => (
                    <div
                      key={item.question.id}
                      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm"
                    >
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--fg-muted)]">
                          Câu {idx + 1} · {item.question.topic}
                        </span>
                        <span
                          className={`text-xs font-bold ${
                            item.isCorrect ? "text-[var(--ok)]" : "text-[var(--danger)]"
                          }`}
                        >
                          {item.isCorrect
                            ? `Đúng (${item.question.answer})`
                            : item.chosen
                              ? `Chọn ${item.chosen} · Đúng ${item.question.answer}`
                              : `Hết giờ · Đúng ${item.question.answer}`}
                        </span>
                      </div>
                      <p className="font-semibold text-[var(--fg)]">{item.question.question}</p>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-muted)]">
                        {item.question.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <div className="lg:col-span-5">
            <GameLeaderboard
              game={config.game}
              title={config.leaderboardTitle}
              refreshKey={leaderboardKey}
            />
          </div>
        </div>
      )}

      {/* Audience Poll Modal */}
      <GlassModal
        open={audienceOpen}
        onClose={() => setAudienceOpen(false)}
        title="Ý kiến khán giả trường quay"
      >
        {audiencePoll && (
          <div className="space-y-4">
            <div className="grid grid-cols-4 items-end gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 pt-6">
              {OPTION_KEYS.map((key) => {
                const pct = audiencePoll[key];
                const isElim = eliminated.has(key);
                return (
                  <div key={key} className="flex flex-col items-center gap-2">
                    <span className="tabular-nums text-xs font-bold text-[var(--fg)]">{pct}%</span>
                    <div className="flex h-36 w-full items-end justify-center rounded-xl bg-[var(--surface-raised)] p-1">
                      <motion.div
                        initial={reducedMotion ? false : { height: 0 }}
                        animate={{ height: `${Math.max(4, pct)}%` }}
                        transition={{ duration: 0.45 }}
                        className={`w-full rounded-lg ${
                          isElim ? "bg-[var(--border)]" : "bg-[var(--accent)]"
                        }`}
                      />
                    </div>
                    <span className="text-xs font-bold text-[var(--fg-muted)]">{key}</span>
                  </div>
                );
              })}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setAudienceOpen(false)}
                className="btn-glass btn-glass-accent"
              >
                <span>Đã hiểu</span>
              </button>
            </div>
          </div>
        )}
      </GlassModal>

      {/* Leaderboard Modal */}
      <GlassModal
        open={leaderboardOpen}
        onClose={() => setLeaderboardOpen(false)}
        title={config.leaderboardTitle}
      >
        <GameLeaderboard
          game={config.game}
          title="Thành tích cao nhất"
          refreshKey={leaderboardKey}
        />
      </GlassModal>
    </main>
  );
}
