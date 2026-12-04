import rawExamsData from "../../data/exams.json";
import rawQbankData from "../../data/qbank.json";

export type QBankSubject = "maths" | "physics";
export type ExamSubjectKey = "maths" | "physics" | "informatics";
export type QBankOptionKey = "A" | "B" | "C" | "D";
export type GradeFilter = "all" | "10" | "11" | "12" | "other";
export type ExamCountOption = 5 | 10 | 15 | 20;

export interface RawExamItem {
  id: number | string;
  subject: number | string;
  grade: number;
  semester: string;
  target: string;
  duration: number;
  questions: number;
  minutes: number;
  title: string;
  topic: string;
  grade_hint?: number;
  subject_hint?: string;
}

export interface NormalizedExamItem {
  id: string;
  subjectKey: ExamSubjectKey;
  subjectLabel: "Toán" | "Vật lý" | "Tin học";
  grade: number;
  semester: string;
  target: string;
  questions: number;
  minutes: number;
  title: string;
  topic: string;
  practiceCount: ExamCountOption;
}

export interface RawChapterItem {
  id: number;
  subject: "Toán" | "Vật lý" | "Tin học";
  grade: number;
  name: string;
}

export interface RawQBankItem {
  id: number;
  grade: number;
  level: 1 | 2 | 3;
  topic: string;
  q: string;
  options: Record<QBankOptionKey, string>;
  answer: QBankOptionKey;
  explain: string;
  hint: string;
}

export interface NormalizedQuestion extends RawQBankItem {
  subject: QBankSubject;
}

export interface ChapterTopicGroup {
  topic: string;
  count: number;
  byLevel: Record<1 | 2 | 3, number>;
}

export interface ChapterWithQBank extends RawChapterItem {
  subjectKey: ExamSubjectKey;
  topics: ChapterTopicGroup[];
  questionCount: number;
  byLevel: Record<1 | 2 | 3, number>;
}

interface RawExamsJson {
  exams: RawExamItem[];
  subjects: Record<string, string>;
  chapters: RawChapterItem[];
}

interface RawQbankJson {
  maths: RawQBankItem[];
  physics: RawQBankItem[];
}

const rawExams = rawExamsData as RawExamsJson;
const rawQbank = rawQbankData as RawQbankJson;

const SUBJECT_MAP: Record<string, "Toán" | "Vật lý" | "Tin học"> = {
  "1": "Toán",
  "2": "Vật lý",
  "6": "Tin học",
  ...(rawExams.subjects as Record<string, "Toán" | "Vật lý" | "Tin học">),
};

function resolveSubjectLabel(exam: RawExamItem): "Toán" | "Vật lý" | "Tin học" {
  const hint = (exam.subject_hint ?? "").trim();
  if (hint === "Toán" || hint === "Vật lý" || hint === "Tin học") {
    return hint;
  }
  const key = String(exam.subject).trim();
  if (SUBJECT_MAP[key]) {
    return SUBJECT_MAP[key];
  }
  const lower = key.toLowerCase();
  if (lower.includes("toán")) return "Toán";
  if (lower.includes("lý") || lower.includes("ly")) return "Vật lý";
  return "Tin học";
}

export function subjectLabelToKey(label: string): ExamSubjectKey {
  if (label === "Toán") return "maths";
  if (label === "Vật lý") return "physics";
  return "informatics";
}

export function subjectKeyToLabel(key: QBankSubject | ExamSubjectKey): "Toán" | "Vật lý" | "Tin học" {
  if (key === "maths") return "Toán";
  if (key === "physics") return "Vật lý";
  return "Tin học";
}

export function snapCountBucket(questions: number): ExamCountOption {
  const capped = Math.min(Math.max(questions, 5), 20);
  if (capped >= 18) return 20;
  if (capped >= 13) return 15;
  if (capped >= 8) return 10;
  return 5;
}

export const NORMALIZED_EXAMS: NormalizedExamItem[] = rawExams.exams.map((exam) => {
  const subjectLabel = resolveSubjectLabel(exam);
  const grade = exam.grade_hint ?? exam.grade;
  const minutes = exam.minutes > 0 ? exam.minutes : exam.duration > 0 ? exam.duration : exam.questions;
  return {
    id: String(exam.id),
    subjectKey: subjectLabelToKey(subjectLabel),
    subjectLabel,
    grade,
    semester: exam.semester,
    target: exam.target,
    questions: exam.questions,
    minutes,
    title: exam.title,
    topic: exam.topic,
    practiceCount: snapCountBucket(exam.questions),
  };
});

export const QBANK_QUESTIONS: Record<QBankSubject, NormalizedQuestion[]> = {
  maths: rawQbank.maths.map((q) => ({ ...q, subject: "maths" })),
  physics: rawQbank.physics.map((q) => ({ ...q, subject: "physics" })),
};

export const ALL_CHAPTERS: RawChapterItem[] = rawExams.chapters;

const TOPIC_TO_CHAPTER_RULES: Array<{
  subject: "Toán" | "Vật lý";
  grade: number;
  chapterId: number;
  keywords: string[];
}> = [
  // Toán 10 (1..9)
  { subject: "Toán", grade: 10, chapterId: 1, keywords: ["tập hợp", "mệnh đề"] },
  { subject: "Toán", grade: 10, chapterId: 2, keywords: ["bất phương trình", "bất đẳng thức", "cực trị"] },
  { subject: "Toán", grade: 10, chapterId: 3, keywords: ["hệ thức lượng", "lượng giác"] },
  { subject: "Toán", grade: 10, chapterId: 4, keywords: ["véctơ", "vectơ"] },
  { subject: "Toán", grade: 10, chapterId: 5, keywords: ["thống kê"] },
  { subject: "Toán", grade: 10, chapterId: 6, keywords: ["hàm số"] },
  { subject: "Toán", grade: 10, chapterId: 7, keywords: ["tọa độ", "oxy"] },
  { subject: "Toán", grade: 10, chapterId: 8, keywords: ["tổ hợp"] },
  { subject: "Toán", grade: 10, chapterId: 9, keywords: ["xác suất"] },

  // Toán 11 (10..18)
  { subject: "Toán", grade: 11, chapterId: 16, keywords: ["đạo hàm", "tiếp tuyến"] },
  { subject: "Toán", grade: 11, chapterId: 10, keywords: ["lượng giác"] },
  { subject: "Toán", grade: 11, chapterId: 11, keywords: ["dãy số", "cấp số"] },
  { subject: "Toán", grade: 11, chapterId: 13, keywords: ["không gian"] },
  { subject: "Toán", grade: 11, chapterId: 14, keywords: ["giới hạn", "liên tục"] },
  { subject: "Toán", grade: 11, chapterId: 18, keywords: ["xác suất", "biến cố"] },

  // Toán 12 (19..24)
  { subject: "Toán", grade: 12, chapterId: 23, keywords: ["oxyz", "mặt cầu"] },
  { subject: "Toán", grade: 12, chapterId: 22, keywords: ["nguyên hàm", "tích phân", "thể tích tròn xoay", "số phức"] },
  { subject: "Toán", grade: 12, chapterId: 20, keywords: ["khối đa diện", "khối tròn xoay", "khối nón", "lăng trụ"] },
  { subject: "Toán", grade: 12, chapterId: 19, keywords: ["đơn điệu", "cực trị", "tiệm cận", "khảo sát", "gtln", "mũ", "logarit"] },

  // Vật lý 10 (25..31)
  { subject: "Vật lý", grade: 10, chapterId: 25, keywords: ["đơn vị si"] },
  { subject: "Vật lý", grade: 10, chapterId: 26, keywords: ["rơi tự do"] },
  { subject: "Vật lý", grade: 10, chapterId: 30, keywords: ["chuyển động tròn", "vũ trụ"] },
  { subject: "Vật lý", grade: 10, chapterId: 29, keywords: ["động lượng", "va chạm"] },
  { subject: "Vật lý", grade: 10, chapterId: 31, keywords: ["biến dạng"] },
  { subject: "Vật lý", grade: 10, chapterId: 28, keywords: ["động năng", "công suất", "đơn vị công", "cơ năng", "thế năng", "nhiệt", "đẳng áp", "trạng thái khí"] },
  { subject: "Vật lý", grade: 10, chapterId: 27, keywords: ["newton", "trọng lực", "ma sát", "mômen", "hấp dẫn", "cầu cong"] },

  // Vật lý 11 (32..35)
  { subject: "Vật lý", grade: 11, chapterId: 33, keywords: ["khúc xạ", "thấu kính", "lăng kính", "phản xạ", "kính thiên văn"] },
  { subject: "Vật lý", grade: 11, chapterId: 35, keywords: ["định luật ôm", "suất điện động", "toàn mạch", "mắc song song", "jun", "nguồn", "faraday"] },
  { subject: "Vật lý", grade: 11, chapterId: 34, keywords: ["điện trường", "tụ điện", "tĩnh điện", "từ trường", "cảm ứng", "len-xơ", "lorenxơ", "tự cảm", "lực từ", "hai dây"] },

  // Vật lý 12 (36..39)
  { subject: "Vật lý", grade: 12, chapterId: 39, keywords: ["hạt nhân", "hụt khối", "phân hạch", "liên kết riêng", "einstein"] },
  { subject: "Vật lý", grade: 12, chapterId: 38, keywords: ["xoay chiều", "sóng điện từ", "rlc", "lc", "máy biến áp", "điện từ", "truyền tải"] },
  { subject: "Vật lý", grade: 12, chapterId: 37, keywords: ["tán sắc", "quang phổ", "giao thoa", "hồng ngoại", "quang điện"] },
  { subject: "Vật lý", grade: 12, chapterId: 36, keywords: ["dao động", "sóng cơ", "sóng âm", "con lắc"] },
];

function matchTopicToChapterId(
  subject: "Toán" | "Vật lý",
  grade: number,
  topic: string,
  chaptersInGroup: RawChapterItem[],
): number | null {
  const normTopic = topic.toLowerCase();
  for (const rule of TOPIC_TO_CHAPTER_RULES) {
    if (rule.subject === subject && rule.grade === grade) {
      if (rule.keywords.some((kw) => normTopic.includes(kw))) {
        return rule.chapterId;
      }
    }
  }
  return chaptersInGroup[0]?.id ?? null;
}

export const CHAPTERS_WITH_QBANK: ChapterWithQBank[] = (() => {
  const map = new Map<number, Map<string, ChapterTopicGroup>>();
  for (const c of ALL_CHAPTERS) {
    map.set(c.id, new Map());
  }

  const processSubject = (subjKey: QBankSubject, subjLabel: "Toán" | "Vật lý") => {
    for (const q of QBANK_QUESTIONS[subjKey]) {
      if (q.grade < 10) continue;
      const group = ALL_CHAPTERS.filter((c) => c.subject === subjLabel && c.grade === q.grade);
      const chapterId = matchTopicToChapterId(subjLabel, q.grade, q.topic, group);
      if (!chapterId) continue;
      const topicMap = map.get(chapterId);
      if (!topicMap) continue;
      const existing = topicMap.get(q.topic) ?? {
        topic: q.topic,
        count: 0,
        byLevel: { 1: 0, 2: 0, 3: 0 },
      };
      existing.count += 1;
      existing.byLevel[q.level] += 1;
      topicMap.set(q.topic, existing);
    }
  };

  processSubject("maths", "Toán");
  processSubject("physics", "Vật lý");

  return ALL_CHAPTERS.map((ch) => {
    const topicMap = map.get(ch.id) ?? new Map<string, ChapterTopicGroup>();
    const topics = Array.from(topicMap.values()).sort((a, b) => b.count - a.count);
    const byLevel: Record<1 | 2 | 3, number> = { 1: 0, 2: 0, 3: 0 };
    let questionCount = 0;
    for (const t of topics) {
      questionCount += t.count;
      byLevel[1] += t.byLevel[1];
      byLevel[2] += t.byLevel[2];
      byLevel[3] += t.byLevel[3];
    }
    return {
      ...ch,
      subjectKey: subjectLabelToKey(ch.subject),
      topics,
      questionCount,
      byLevel,
    };
  });
})();

export function getPoolQuestions(
  subject: QBankSubject,
  grade: GradeFilter,
): NormalizedQuestion[] {
  const all = QBANK_QUESTIONS[subject];
  if (grade === "all") return all;
  if (grade === "other") {
    return subject === "maths" ? all.filter((q) => q.grade <= 9) : [];
  }
  const numeric = Number(grade);
  return all.filter((q) => q.grade === numeric);
}

export function getGradeStats(subject: QBankSubject, grade: number) {
  const qs = QBANK_QUESTIONS[subject].filter((q) => q.grade === grade);
  const byLevel = { 1: 0, 2: 0, 3: 0 };
  for (const q of qs) byLevel[q.level] += 1;
  const label = subjectKeyToLabel(subject);
  const chapterCount = ALL_CHAPTERS.filter(
    (c) => c.subject === label && c.grade === grade,
  ).length;
  const examCount = NORMALIZED_EXAMS.filter(
    (e) => e.subjectKey === subject && e.grade === grade,
  ).length;
  return { total: qs.length, byLevel, chapterCount, examCount };
}

export const TOTAL_QBANK_COUNT =
  QBANK_QUESTIONS.maths.length + QBANK_QUESTIONS.physics.length;

export const LEVEL_LABELS: Record<1 | 2 | 3, string> = {
  1: "Nhận biết",
  2: "Thông hiểu",
  3: "Vận dụng",
};
