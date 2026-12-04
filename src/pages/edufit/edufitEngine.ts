import type {
  EduFitPersistedState,
  ExamCombo,
  FieldGroup,
  FieldGroupFitResult,
  MajorFitResult,
  ProbabilityZone,
  RiasecDataset,
  RiasecProfileResult,
  RiasecQuestion,
  SchoolItem,
  TraitCode,
} from "./edufitTypes";

export const EDUFIT_STORAGE_KEY = "ts_v2_edufit_answers";

export const TRAIT_ORDER: readonly TraitCode[] = ["R", "I", "A", "S", "E", "C"] as const;

export const EXAM_COMBOS: { id: ExamCombo; label: string; subjects: string }[] = [
  { id: "A00", label: "A00", subjects: "Toán, Lý, Hóa" },
  { id: "A01", label: "A01", subjects: "Toán, Lý, Anh" },
  { id: "D01", label: "D01", subjects: "Toán, Văn, Anh" },
  { id: "B00", label: "B00", subjects: "Toán, Hóa, Sinh" },
  { id: "C00", label: "C00", subjects: "Văn, Sử, Địa" },
];

export const LIKERT_OPTIONS: { value: number; label: string }[] = [
  { value: 1, label: "Rất không thích" },
  { value: 2, label: "Không thích" },
  { value: 3, label: "Trung lập" },
  { value: 4, label: "Thích" },
  { value: 5, label: "Rất thích" },
];

export const DEFAULT_PERSISTED_STATE: EduFitPersistedState = {
  answers: {},
  expectedScore: 25.5,
  combo: "A01",
  digitalSkill: 7,
};

export function decodeHtmlEntities(input: string): string {
  return input.replace(/&amp;/g, "&");
}

export function formatQuestionDescription(q: RiasecQuestion, globalIndex: number): string {
  const prefix = `Câu ${globalIndex + 1} ${q.tag} `;
  if (q.text.startsWith(prefix)) {
    return q.text.slice(prefix.length).trim();
  }
  return q.text;
}

export function loadEduFitState(): EduFitPersistedState {
  try {
    const raw = localStorage.getItem(EDUFIT_STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED_STATE;
    const parsed = JSON.parse(raw) as Partial<EduFitPersistedState>;
    const comboValid = EXAM_COMBOS.some((c) => c.id === parsed.combo);
    return {
      answers: parsed.answers && typeof parsed.answers === "object" ? parsed.answers : {},
      expectedScore:
        typeof parsed.expectedScore === "number" && Number.isFinite(parsed.expectedScore)
          ? clamp(parsed.expectedScore, 0, 30)
          : DEFAULT_PERSISTED_STATE.expectedScore,
      combo: comboValid ? (parsed.combo as ExamCombo) : DEFAULT_PERSISTED_STATE.combo,
      digitalSkill:
        typeof parsed.digitalSkill === "number" && Number.isFinite(parsed.digitalSkill)
          ? clamp(parsed.digitalSkill, 0, 10)
          : DEFAULT_PERSISTED_STATE.digitalSkill,
    };
  } catch {
    return DEFAULT_PERSISTED_STATE;
  }
}

export function saveEduFitState(state: EduFitPersistedState): void {
  try {
    localStorage.setItem(EDUFIT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota failure
  }
}

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function createDemoAnswers(questions: RiasecQuestion[]): Record<string, number> {
  // Deterministic realistic student profile emphasizing I, R, C with natural variation
  const baseByTrait: Record<TraitCode, number[]> = {
    I: [5, 5, 4, 5, 4, 5, 4, 5, 4, 5],
    R: [4, 5, 3, 4, 4, 4, 5, 4, 4, 3],
    C: [4, 4, 4, 5, 3, 4, 4, 4, 5, 3],
    E: [3, 4, 3, 3, 4, 3, 3, 2, 4, 3],
    A: [3, 2, 3, 4, 2, 3, 3, 2, 3, 2],
    S: [2, 3, 2, 3, 2, 3, 2, 2, 3, 2],
  };
  const counters: Record<TraitCode, number> = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
  const out: Record<string, number> = {};
  for (const q of questions) {
    const idx = counters[q.trait];
    counters[q.trait] = idx + 1;
    out[q.id] = baseByTrait[q.trait][idx % 10] ?? 3;
  }
  return out;
}

export function computeRiasecProfile(
  dataset: RiasecDataset,
  answers: Record<string, number>,
): RiasecProfileResult {
  const sums: Record<TraitCode, number> = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
  const counts: Record<TraitCode, number> = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };

  for (const q of dataset.questions) {
    const val = answers[q.id];
    if (typeof val === "number" && val >= 1 && val <= 5) {
      sums[q.trait] += val;
      counts[q.trait] += 1;
    }
  }

  const traitPercent: Record<TraitCode, number> = { R: 0, I: 0, A: 0, S: 0, E: 0, C: 0 };
  for (const code of TRAIT_ORDER) {
    if (counts[code] > 0) {
      const avg = sums[code] / counts[code];
      traitPercent[code] = Math.round(((avg - 1) / 4) * 100);
    }
  }

  const rankedTraits = [...dataset.traits]
    .map((trait) => ({
      trait,
      percent: traitPercent[trait.code],
      count: counts[trait.code],
    }))
    .sort((a, b) => {
      if (b.percent !== a.percent) return b.percent - a.percent;
      return TRAIT_ORDER.indexOf(a.trait.code) - TRAIT_ORDER.indexOf(b.trait.code);
    });

  const answeredCount = Object.values(counts).reduce((acc, c) => acc + c, 0);
  const hollandCode =
    answeredCount > 0 ? rankedTraits.slice(0, 3).map((x) => x.trait.code).join("") : "---";

  return {
    answeredCount,
    totalQuestions: dataset.questions.length,
    traitCounts: counts,
    traitPercent,
    hollandCode,
    rankedTraits,
  };
}

export function computeRiasecSimilarity(
  majorRiasec: string,
  traitPercent: Record<TraitCode, number>,
  hollandCode: string,
): number {
  const letters = majorRiasec.toUpperCase().slice(0, 3).split("") as TraitCode[];
  const weights = [0.5, 0.3, 0.2];

  let weightedScore = 0;
  let overlapScore = 0;
  const userTop = hollandCode.split("");

  letters.forEach((code, idx) => {
    const traitVal = traitPercent[code] ?? 0;
    weightedScore += traitVal * (weights[idx] ?? 0);
    const userPos = userTop.indexOf(code);
    if (userPos === idx) {
      overlapScore += weights[idx] * 100;
    } else if (userPos !== -1) {
      overlapScore += weights[idx] * 65;
    }
  });

  return Math.round(clamp(0.75 * weightedScore + 0.25 * overlapScore, 0, 100));
}

export function computeAdmissionProbability(score: number, cutoff: number): number {
  const prob = (1 / (1 + Math.exp(-(score - cutoff + 0.3) * 2.2))) * 100;
  return clamp(Math.round(prob * 10) / 10, 0.1, 99.9);
}

export function getProbabilityZone(probability: number): ProbabilityZone {
  if (probability >= 90) return "safe";
  if (probability >= 70) return "target";
  return "stretch";
}

function normalizeName(s: string): string {
  return decodeHtmlEntities(s)
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/&/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function resolveFieldGroup(
  majorName: string,
  fieldGroups: FieldGroup[],
): { group: string; officialMajors: FieldGroup["majors"] } {
  const target = normalizeName(majorName);

  for (const fg of fieldGroups) {
    for (const m of fg.majors) {
      if (normalizeName(m.code) === target) {
        return { group: fg.group, officialMajors: fg.majors };
      }
    }
  }

  for (const fg of fieldGroups) {
    for (const m of fg.majors) {
      const norm = normalizeName(m.code);
      if (norm.includes(target) || target.includes(norm)) {
        return { group: fg.group, officialMajors: fg.majors };
      }
    }
  }

  // Token overlap fallback for composite names like "Khoa học Máy tính & AI" or "Kinh tế Quốc tế"
  const tokens = target.split(" ").filter((t) => t.length > 2);
  let bestGroup = fieldGroups[0];
  let bestScore = -1;
  for (const fg of fieldGroups) {
    for (const m of fg.majors) {
      const norm = normalizeName(m.code);
      const hits = tokens.filter((t) => norm.includes(t)).length;
      if (hits > bestScore) {
        bestScore = hits;
        bestGroup = fg;
      }
    }
  }

  return { group: bestGroup.group, officialMajors: bestGroup.majors };
}

export function computeNationalRankings(
  schools: SchoolItem[],
  fieldGroups: FieldGroup[],
  profile: RiasecProfileResult,
  expectedScore: number,
  combo: ExamCombo,
  digitalSkill: number,
): { majors: MajorFitResult[]; fieldGroupMatches: FieldGroupFitResult[] } {
  const byMajor = new Map<
    string,
    {
      riasec: string;
      allEntries: { school: string; cutoff: number; blocks: string[] }[];
      comboEntries: { school: string; cutoff: number; blocks: string[] }[];
    }
  >();

  for (const u of schools) {
    for (const m of u.majors) {
      let bucket = byMajor.get(m.name);
      if (!bucket) {
        bucket = { riasec: m.riasec, allEntries: [], comboEntries: [] };
        byMajor.set(m.name, bucket);
      }
      const entry = { school: u.short_name, cutoff: m.cutoff, blocks: m.blocks };
      bucket.allEntries.push(entry);
      if (m.blocks.includes(combo)) {
        bucket.comboEntries.push(entry);
      }
    }
  }

  const digitalScore = Math.round(clamp(digitalSkill / 10, 0, 1) * 100);
  const majorResults: MajorFitResult[] = [];

  for (const [name, bucket] of byMajor.entries()) {
    const comboSupported = bucket.comboEntries.length > 0;
    const activeEntries = comboSupported ? bucket.comboEntries : bucket.allEntries;
    const cutoffs = activeEntries.map((e) => e.cutoff);
    const avgCutoff =
      Math.round((cutoffs.reduce((sum, c) => sum + c, 0) / cutoffs.length) * 100) / 100;
    const minCutoff = Math.min(...cutoffs);
    const maxCutoff = Math.max(...cutoffs);

    // Exact methodology formula: Fit-Score = 0.40*Học_thuật + 0.35*RIASEC + 0.25*Năng_lực_số
    const academicScore = Math.round(clamp(expectedScore / avgCutoff, 0, 1) * 100);
    const riasecScore = computeRiasecSimilarity(
      bucket.riasec,
      profile.traitPercent,
      profile.hollandCode,
    );
    const fitScore = Math.round(
      (0.4 * academicScore + 0.35 * riasecScore + 0.25 * digitalScore) * 10,
    ) / 10;

    const probability = computeAdmissionProbability(expectedScore, avgCutoff);
    const zone = getProbabilityZone(probability);
    const resolved = resolveFieldGroup(name, fieldGroups);

    majorResults.push({
      name,
      fieldGroup: resolved.group,
      fieldMajors: resolved.officialMajors,
      riasec: bucket.riasec,
      fitScore,
      academicScore,
      riasecScore,
      digitalScore,
      avgCutoff,
      minCutoff,
      maxCutoff,
      probability,
      zone,
      matchingSchoolsCount: bucket.comboEntries.length,
      totalSchoolsCount: bucket.allEntries.length,
      comboSupported,
      sampleSchools: activeEntries.slice(0, 4).map((e) => e.school),
    });
  }

  majorResults.sort((a, b) => {
    if (a.comboSupported !== b.comboSupported) return a.comboSupported ? -1 : 1;
    return b.fitScore - a.fitScore;
  });

  const groupMap = new Map<string, FieldGroupFitResult>();
  for (const fg of fieldGroups) {
    groupMap.set(fg.group, {
      group: fg.group,
      topFitScore: 0,
      matchedMajors: [],
      officialMajors: fg.majors,
    });
  }

  for (const m of majorResults) {
    const g = groupMap.get(m.fieldGroup);
    if (g) {
      g.matchedMajors.push(m);
      g.topFitScore = Math.max(g.topFitScore, m.fitScore);
    }
  }

  const fieldGroupMatches = Array.from(groupMap.values()).sort((a, b) => {
    if (a.matchedMajors.length > 0 && b.matchedMajors.length === 0) return -1;
    if (b.matchedMajors.length > 0 && a.matchedMajors.length === 0) return 1;
    return b.topFitScore - a.topFitScore;
  });

  return { majors: majorResults, fieldGroupMatches };
}

export function getSchoolBadgeCategory(badge: string): string {
  const bl = badge.toLowerCase();
  if (bl.includes("y dược") || bl.includes("sức khỏe") || bl.includes("y học")) {
    return "Y Dược";
  }
  if (
    bl.includes("cntt") ||
    bl.includes("kỹ thuật") ||
    bl.includes("công nghệ") ||
    bl.includes("kiến trúc") ||
    bl.includes("xây dựng") ||
    bl.includes("giao thông") ||
    bl.includes("hàng không") ||
    bl.includes("nông nghiệp")
  ) {
    return "Kỹ thuật & CNTT";
  }
  if (
    bl.includes("kinh tế") ||
    bl.includes("tài chính") ||
    bl.includes("ngân hàng") ||
    bl.includes("thương mại") ||
    bl.includes("luật")
  ) {
    return "Kinh tế & Luật";
  }
  if (
    bl.includes("sư phạm") ||
    bl.includes("giáo dục") ||
    bl.includes("ngoại ngữ") ||
    bl.includes("khxh") ||
    bl.includes("báo chí") ||
    bl.includes("ngoại giao") ||
    bl.includes("khoa học")
  ) {
    return "Sư phạm & KHXH";
  }
  if (
    bl.includes("an ninh") ||
    bl.includes("cảnh sát") ||
    bl.includes("quân") ||
    bl.includes("sĩ quan")
  ) {
    return "Quân sự & An ninh";
  }
  return "Đa ngành & Nghệ thuật";
}
