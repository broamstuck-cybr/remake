import { useMemo } from "react";
import rawMath from "../data/arena-math.json";
import { QuizArenaEngine } from "./games/QuizArenaEngine";
import type { OptionKey, QuizArenaConfig, QuizQuestion } from "./games/quizTypes";

interface RawMathItem {
  id: number;
  grade: number;
  level: number;
  topic: string;
  question: string;
  options: Record<OptionKey, string>;
  answer: string;
  explanation: string;
  queen_hint: string;
}

const QUESTIONS: QuizQuestion[] = (rawMath as RawMathItem[]).map((item) => ({
  id: item.id,
  grade: item.grade,
  level: item.level,
  topic: item.topic,
  question: item.question,
  options: item.options,
  answer: item.answer as OptionKey,
  explanation: item.explanation,
  advisorHint: item.queen_hint,
}));

export function MathQueenPage() {
  const config = useMemo<QuizArenaConfig>(() => {
    const l1 = QUESTIONS.filter((q) => q.level === 1).length;
    const l2 = QUESTIONS.filter((q) => q.level === 2).length;
    const l3 = QUESTIONS.filter((q) => q.level === 3).length;

    return {
      game: "math",
      title: "Nữ hoàng Toán học",
      subtitle:
        "Chinh phục thử thách Toán học từ cơ bản đến nâng cao cùng cố vấn Hypatia.",
      advisorName: "Hypatia",
      questions: QUESTIONS,
      primaryFilters: [
        { id: "all", label: "Tất cả", count: QUESTIONS.length },
        { id: "level-1", label: "Mức 1 · Cơ bản", count: l1 },
        { id: "level-2", label: "Mức 2 · Vận dụng", count: l2 },
        { id: "level-3", label: "Mức 3 · Nâng cao", count: l3 },
      ],
      secondaryLabel: "Cấp học / Khối lớp",
      secondaryOptions: [
        { id: "all", label: "Tất cả khối (Lớp 2–12)" },
        { id: "2-9", label: "Tiểu học & THCS (Lớp 2–9)" },
        { id: "10", label: "THPT — Lớp 10" },
        { id: "11", label: "THPT — Lớp 11" },
        { id: "12", label: "THPT — Lớp 12" },
      ],
      filterQuestion: (q, levelScope, gradeScope) => {
        const levelOk =
          levelScope === "all" ||
          (levelScope === "level-1" && q.level === 1) ||
          (levelScope === "level-2" && q.level === 2) ||
          (levelScope === "level-3" && q.level === 3);

        const gradeOk =
          gradeScope === "all" ||
          (gradeScope === "2-9" && q.grade <= 9) ||
          String(q.grade) === gradeScope;

        return levelOk && gradeOk;
      },
      leaderboardTitle: "Bảng vàng Toán học",
    };
  }, []);

  return <QuizArenaEngine config={config} />;
}

export default MathQueenPage;
