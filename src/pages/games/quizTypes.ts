export type OptionKey = "A" | "B" | "C" | "D";

export const OPTION_KEYS: readonly OptionKey[] = ["A", "B", "C", "D"] as const;

export type QuizModeCount = 5 | 10 | 15;

export interface QuizQuestion {
  id: number;
  grade: number;
  level: number;
  topic: string;
  question: string;
  options: Record<OptionKey, string>;
  answer: OptionKey;
  explanation: string;
  advisorHint: string;
}

export interface QuizFilterScope {
  id: string;
  label: string;
  count?: number;
}

export interface QuizArenaConfig {
  game: "physics" | "math";
  title: string;
  subtitle: string;
  advisorName: string;
  questions: QuizQuestion[];
  primaryFilters: QuizFilterScope[];
  filterQuestion: (q: QuizQuestion, primaryId: string, secondaryId: string) => boolean;
  secondaryLabel?: string;
  secondaryOptions?: { id: string; label: string }[];
  leaderboardTitle: string;
}

export const PRIZE_LADDERS: Record<QuizModeCount, { amount: number; milestone: boolean }[]> = {
  5: [
    { amount: 1_000_000, milestone: false },
    { amount: 3_000_000, milestone: false },
    { amount: 10_000_000, milestone: true },
    { amount: 30_000_000, milestone: false },
    { amount: 80_000_000, milestone: true },
  ],
  10: [
    { amount: 500_000, milestone: false },
    { amount: 1_000_000, milestone: false },
    { amount: 2_000_000, milestone: false },
    { amount: 5_000_000, milestone: true },
    { amount: 10_000_000, milestone: false },
    { amount: 20_000_000, milestone: false },
    { amount: 35_000_000, milestone: true },
    { amount: 55_000_000, milestone: false },
    { amount: 85_000_000, milestone: false },
    { amount: 120_000_000, milestone: true },
  ],
  15: [
    { amount: 200_000, milestone: false },
    { amount: 400_000, milestone: false },
    { amount: 600_000, milestone: false },
    { amount: 1_000_000, milestone: false },
    { amount: 2_000_000, milestone: true },
    { amount: 3_000_000, milestone: false },
    { amount: 6_000_000, milestone: false },
    { amount: 10_000_000, milestone: false },
    { amount: 14_000_000, milestone: false },
    { amount: 22_000_000, milestone: true },
    { amount: 30_000_000, milestone: false },
    { amount: 40_000_000, milestone: false },
    { amount: 60_000_000, milestone: false },
    { amount: 85_000_000, milestone: false },
    { amount: 150_000_000, milestone: true },
  ],
};

export function formatPrize(amount: number): string {
  return `${amount.toLocaleString("vi-VN")} đ`;
}

export function shuffleArray<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildRampingDeck(pool: QuizQuestion[], count: QuizModeCount): QuizQuestion[] {
  const byLevel = new Map<number, QuizQuestion[]>();
  for (const q of pool) {
    const bucket = byLevel.get(q.level) ?? [];
    bucket.push(q);
    byLevel.set(q.level, bucket);
  }
  const levels = Array.from(byLevel.keys()).sort((a, b) => a - b);
  const perLevelTarget = Math.ceil(count / Math.max(1, levels.length));
  const picked: QuizQuestion[] = [];
  const usedIds = new Set<number>();

  for (const lvl of levels) {
    const shuffled = shuffleArray(byLevel.get(lvl) ?? []);
    for (const q of shuffled.slice(0, perLevelTarget)) {
      if (picked.length < count) {
        picked.push(q);
        usedIds.add(q.id);
      }
    }
  }

  if (picked.length < count) {
    const remaining = shuffleArray(pool.filter((q) => !usedIds.has(q.id)));
    for (const q of remaining) {
      if (picked.length >= count) break;
      picked.push(q);
    }
  }

  return picked.sort((a, b) => a.level - b.level).slice(0, count);
}
