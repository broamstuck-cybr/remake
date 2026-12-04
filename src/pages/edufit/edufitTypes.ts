export type TraitCode = "R" | "I" | "A" | "S" | "E" | "C";

export type ExamCombo = "A00" | "A01" | "D01" | "B00" | "C00";

export type ProbabilityZone = "safe" | "target" | "stretch";

export interface RiasecTrait {
  code: TraitCode;
  name: string;
  summary: string;
}

export interface RiasecQuestion {
  id: string;
  trait: TraitCode;
  tag: string;
  text: string;
}

export interface FieldGroupMajor {
  code: string;
  name: string;
}

export interface FieldGroup {
  group: string;
  majors: FieldGroupMajor[];
}

export interface RiasecDataset {
  traits: RiasecTrait[];
  questions: RiasecQuestion[];
  fieldGroups: FieldGroup[];
}

export interface SchoolMajor {
  name: string;
  blocks: string[];
  cutoff: number;
  riasec: string;
}

export interface SchoolItem {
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
  majors: SchoolMajor[];
}

export interface MethodologyPillar {
  id: string;
  title: string;
  summary: string;
}

export interface MethodologyMetric {
  label: string;
  value: string;
}

export interface MethodologyDataset {
  title: string;
  mission: string;
  formula: string;
  pillars: MethodologyPillar[];
  metrics: MethodologyMetric[];
  responsibleAi: string[];
  references: string[];
}

export interface EduFitPersistedState {
  answers: Record<string, number>;
  expectedScore: number;
  combo: ExamCombo;
  digitalSkill: number;
}

export interface RiasecProfileResult {
  answeredCount: number;
  totalQuestions: number;
  traitCounts: Record<TraitCode, number>;
  traitPercent: Record<TraitCode, number>;
  hollandCode: string;
  rankedTraits: { trait: RiasecTrait; percent: number; count: number }[];
}

export interface MajorFitResult {
  name: string;
  fieldGroup: string;
  fieldMajors: FieldGroupMajor[];
  riasec: string;
  fitScore: number;
  academicScore: number;
  riasecScore: number;
  digitalScore: number;
  avgCutoff: number;
  minCutoff: number;
  maxCutoff: number;
  probability: number;
  zone: ProbabilityZone;
  matchingSchoolsCount: number;
  totalSchoolsCount: number;
  comboSupported: boolean;
  sampleSchools: string[];
}

export interface FieldGroupFitResult {
  group: string;
  topFitScore: number;
  matchedMajors: MajorFitResult[];
  officialMajors: FieldGroupMajor[];
}
