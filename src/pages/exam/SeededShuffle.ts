import {
  getPoolQuestions,
  type ExamCountOption,
  type GradeFilter,
  type NormalizedQuestion,
  type QBankSubject,
} from "./examData";

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seededShuffle<T>(items: readonly T[], seed: number): T[] {
  const arr = [...items];
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j]!;
    arr[j] = tmp!;
  }
  return arr;
}

export function createSeed(): number {
  return Math.floor(Date.now() % 2147483647) ^ Math.floor(Math.random() * 1000003);
}

export function pickExamQuestions(options: {
  subject: QBankSubject;
  grade: GradeFilter;
  count: ExamCountOption;
  seed: number;
  topicHint?: string;
}): NormalizedQuestion[] {
  const { subject, grade, count, seed, topicHint } = options;
  const pool = getPoolQuestions(subject, grade);
  if (pool.length === 0) return [];

  if (topicHint && topicHint.trim().length > 0) {
    const kw = topicHint.trim().toLowerCase();
    const prioritized = pool.filter((q) => q.topic.toLowerCase().includes(kw));
    const rest = pool.filter((q) => !q.topic.toLowerCase().includes(kw));
    const combined = [
      ...seededShuffle(prioritized, seed),
      ...seededShuffle(rest, seed + 17),
    ];
    return combined.slice(0, Math.min(count, combined.length));
  }

  return seededShuffle(pool, seed).slice(0, Math.min(count, pool.length));
}
