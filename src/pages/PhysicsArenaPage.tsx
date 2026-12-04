import { useMemo } from "react";
import rawPhysics from "../data/arena-physics.json";
import { QuizArenaEngine } from "./games/QuizArenaEngine";
import type { OptionKey, QuizArenaConfig, QuizQuestion } from "./games/quizTypes";

interface RawPhysicsItem {
  id: number;
  grade: number;
  level: number;
  topic: string;
  question: string;
  options: Record<OptionKey, string>;
  answer: string;
  explanation: string;
  newton_hint: string;
}

const QUESTIONS: QuizQuestion[] = (rawPhysics as RawPhysicsItem[]).map((item) => ({
  id: item.id,
  grade: item.grade,
  level: item.level,
  topic: item.topic,
  question: item.question,
  options: item.options,
  answer: item.answer as OptionKey,
  explanation: item.explanation,
  advisorHint: item.newton_hint,
}));

export function PhysicsArenaPage() {
  const config = useMemo<QuizArenaConfig>(() => {
    const c10 = QUESTIONS.filter((q) => q.grade === 10).length;
    const c11 = QUESTIONS.filter((q) => q.grade === 11).length;
    const c12 = QUESTIONS.filter((q) => q.grade === 12).length;

    return {
      game: "physics",
      title: "Đấu trường Vật lý",
      subtitle:
        "Vượt qua các mốc câu hỏi tăng dần độ khó với 3 quyền trợ giúp và cố vấn Newton.",
      advisorName: "Newton",
      questions: QUESTIONS,
      primaryFilters: [
        { id: "all", label: "Tất cả", count: QUESTIONS.length },
        { id: "10", label: "Lớp 10", count: c10 },
        { id: "11", label: "Lớp 11", count: c11 },
        { id: "12", label: "Lớp 12", count: c12 },
      ],
      filterQuestion: (q, gradeId) => gradeId === "all" || String(q.grade) === gradeId,
      leaderboardTitle: "Bảng vàng Vật lý",
    };
  }, []);

  return <QuizArenaEngine config={config} />;
}

export default PhysicsArenaPage;
