export type ThemeMode = "dark" | "light";

export interface CourseLevel {
  id: string;
  grade: string;
  title: string;
  focus: string;
  summary: string;
  links: string[];
}

export interface CourseItem {
  id: string;
  num: string;
  title: string;
  level: string;
  route: string;
  hours: string;
  tag: string;
  summary: string;
  highlights: string[];
  syllabus: string[];
}

export interface RoomItem {
  id: string;
  num: string;
  group: "HỌC TẬP" | "LUYỆN TẬP" | "ĐẤU TRƯỜNG";
  title: string;
  metric: string;
  route: string;
  desc: string;
}

export interface SimControl {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  default: number;
  unit?: string;
}

export interface SimItem {
  id: string;
  num: number;
  domain: string;
  group: string;
  grade: number | string;
  title: string;
  subtitle: string;
  badge: string;
  thumb: string;
  formulas: string[];
  guide: string;
  engine: string;
  controls: SimControl[];
}

export interface ArticleItem {
  id: string;
  title: string;
  category: string;
  desc: string;
  duration: string;
  video: string;
  cover: string;
}

export interface DocItem {
  id: number;
  title: string;
  topic: string;
  grade: string;
  format: string;
  size: string;
  downloads: number;
  desc: string;
}

export interface ExamItem {
  id: string | number;
  subject: string;
  grade: number;
  semester: string;
  target: string;
  duration: string;
  questions: number;
  minutes: number;
  title: string;
  topic: string;
}

export interface ChapterItem {
  id: string;
  subject: string;
  grade: number;
  name: string;
}

export interface QuestionBankItem {
  id: string | number;
  grade: number;
  level: number | string;
  topic: string;
  q: string;
  options: string[];
  answer: number | string;
  explain: string;
  hint?: string;
}

export interface ArenaQuestion {
  id: string | number;
  grade: number | string;
  level: number | string;
  topic: string;
  question: string;
  options: string[];
  answer: number | string;
  explanation?: string;
  newton_hint?: string;
  queen_hint?: string;
}

export interface TypingPassage {
  id: string | number;
  title: string;
  category: string;
  text: string;
}

export interface RiasecQuestion {
  id: string;
  trait: "R" | "I" | "A" | "S" | "E" | "C";
  tag: string;
  text: string;
}

export interface UniversityItem {
  code: string;
  name: string;
  short_name: string;
  address: string;
  region: string;
  location: string;
  logo: string;
  badge: string;
  website: string;
  hotline: string;
  majors: {
    name: string;
    blocks: string[];
    cutoff: number;
    riasec: string;
  }[];
}
