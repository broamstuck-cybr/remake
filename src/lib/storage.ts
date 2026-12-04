import type { ThemeMode } from "../types";

const KEYS = {
  theme: "ts_v2_theme",
  corgi: "ts_v2_corgi_visible",
  student: "ts_v2_student_session",
  pyDone: "ts_v2_py_lessons_done",
  pyScores: "ts_v2_py_quiz_scores",
  examHistory: "ts_v2_exam_history",
  gameScores: "ts_v2_game_scores",
  tasksDone: "ts_v2_tasks_done",
  joinedClasses: "ts_v2_joined_classes",
  labProjects: "ts_v2_lab_projects",
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, val: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota failure
  }
}

export function getTheme(): ThemeMode {
  try {
    const t = localStorage.getItem(KEYS.theme);
    return t === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function setTheme(mode: ThemeMode): void {
  document.documentElement.dataset.theme = mode;
  try {
    localStorage.setItem(KEYS.theme, mode);
  } catch {
    // ignore
  }
}

export function getCorgiVisible(): boolean {
  try {
    const v = localStorage.getItem(KEYS.corgi);
    return v === null ? true : v === "1";
  } catch {
    return true;
  }
}

export function setCorgiVisible(visible: boolean): void {
  try {
    localStorage.setItem(KEYS.corgi, visible ? "1" : "0");
    window.dispatchEvent(new CustomEvent("ts:corgi-toggle", { detail: { visible } }));
  } catch {
    // ignore
  }
}

export interface StudentSession {
  signedIn: boolean;
  name: string;
  grade: string;
  className: string;
}

export function getStudentSession(): StudentSession {
  return readJson<StudentSession>(KEYS.student, {
    signedIn: false,
    name: "Học viên TeenSchools",
    grade: "Khối 10",
    className: "Lớp Tin học 10 — Mẫu",
  });
}

export function saveStudentSession(session: StudentSession): void {
  writeJson(KEYS.student, session);
  window.dispatchEvent(new CustomEvent("ts:session-change", { detail: session }));
}

export function getCompletedPythonLessons(): number[] {
  return readJson<number[]>(KEYS.pyDone, [1]);
}

export function markPythonLessonDone(lessonId: number, score?: number): number[] {
  const cur = new Set(getCompletedPythonLessons());
  cur.add(lessonId);
  const next = Array.from(cur).sort((a, b) => a - b);
  writeJson(KEYS.pyDone, next);
  if (typeof score === "number") {
    const scores = readJson<Record<string, number>>(KEYS.pyScores, {});
    scores[String(lessonId)] = Math.max(scores[String(lessonId)] ?? 0, score);
    writeJson(KEYS.pyScores, scores);
  }
  return next;
}

export function getPythonQuizScores(): Record<string, number> {
  return readJson<Record<string, number>>(KEYS.pyScores, { "1": 8.5 });
}

export interface ExamAttempt {
  id: string;
  subject: string;
  grade: number | string;
  score: number;
  correct: number;
  total: number;
  date: string;
}

export function getExamHistory(): ExamAttempt[] {
  return readJson<ExamAttempt[]>(KEYS.examHistory, []);
}

export function addExamAttempt(item: ExamAttempt): ExamAttempt[] {
  const list = [item, ...getExamHistory()].slice(0, 20);
  writeJson(KEYS.examHistory, list);
  return list;
}

export interface GameScoreEntry {
  game: "physics" | "math" | "typing";
  player: string;
  score: number;
  metric: string;
  date: string;
}

export function getGameScores(game: "physics" | "math" | "typing"): GameScoreEntry[] {
  const all = readJson<GameScoreEntry[]>(KEYS.gameScores, []);
  return all.filter((x) => x.game === game);
}

export function addGameScore(entry: GameScoreEntry): void {
  const all = readJson<GameScoreEntry[]>(KEYS.gameScores, []);
  all.unshift(entry);
  writeJson(KEYS.gameScores, all.slice(0, 60));
}

export function getTasksDone(): Record<string, boolean> {
  return readJson<Record<string, boolean>>(KEYS.tasksDone, { a1: true });
}

export function toggleTaskDone(id: string): Record<string, boolean> {
  const cur = getTasksDone();
  cur[id] = !cur[id];
  writeJson(KEYS.tasksDone, cur);
  return cur;
}

export function getJoinedClasses(): string[] {
  return readJson<string[]>(KEYS.joinedClasses, ["TS-DEMO"]);
}

export function joinClassCode(code: string): string[] {
  const clean = code.trim().toUpperCase();
  const cur = new Set(getJoinedClasses());
  if (clean) cur.add(clean);
  const next = Array.from(cur);
  writeJson(KEYS.joinedClasses, next);
  return next;
}

export interface SavedLabProject {
  id: string;
  name: string;
  mode: "python" | "scratch";
  code: string;
  updatedAt: string;
}

export function getLabProjects(): SavedLabProject[] {
  return readJson<SavedLabProject[]>(KEYS.labProjects, []);
}

export function saveLabProject(proj: SavedLabProject): SavedLabProject[] {
  const list = getLabProjects().filter((p) => p.id !== proj.id);
  list.unshift(proj);
  writeJson(KEYS.labProjects, list.slice(0, 15));
  return list;
}
