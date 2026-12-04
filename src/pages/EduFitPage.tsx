import { useCallback, useEffect, useState } from "react";
import { GraduationCap } from "@phosphor-icons/react";
import { LiquidTabs, type LiquidTabItem } from "../components/pinui";
import methodologyJson from "../data/edufit-methodology.json";
import riasecJson from "../data/edufit-riasec.json";
import schoolsJson from "../data/edufit-schools.json";
import {
  DEFAULT_PERSISTED_STATE,
  loadEduFitState,
  saveEduFitState,
} from "./edufit/edufitEngine";
import type {
  EduFitPersistedState,
  ExamCombo,
  MethodologyDataset,
  RiasecDataset,
  SchoolItem,
} from "./edufit/edufitTypes";
import { TabMethodology } from "./edufit/TabMethodology";
import { TabNationalSurvey } from "./edufit/TabNationalSurvey";
import { TabSchoolsForecast } from "./edufit/TabSchoolsForecast";

const riasecData = riasecJson as RiasecDataset;
const schoolsData = schoolsJson as SchoolItem[];
const methodologyData = methodologyJson as MethodologyDataset;

type EduFitTabId = "national" | "schools" | "methodology";

export function EduFitPage() {
  const [activeTab, setActiveTab] = useState<EduFitTabId>("national");
  const [state, setState] = useState<EduFitPersistedState>(() => loadEduFitState());

  useEffect(() => {
    saveEduFitState(state);
  }, [state]);

  const answeredCount = Object.keys(state.answers).length;

  const tabs: LiquidTabItem[] = [
    {
      id: "national",
      label: "Dự phóng toàn quốc (RIASEC 60 câu)",
      badge: `${answeredCount}/60`,
    },
    {
      id: "schools",
      label: "Dự phóng theo 61 trường ĐH",
      badge: `${schoolsData.length}`,
    },
    {
      id: "methodology",
      label: "Cơ sở khoa học & AI",
    },
  ];

  const handleAnswerChange = useCallback((questionId: string, value: number) => {
    setState((prev) => ({
      ...prev,
      answers: { ...prev.answers, [questionId]: value },
    }));
  }, []);

  const handleSetAllAnswers = useCallback((nextAnswers: Record<string, number>) => {
    setState((prev) => ({ ...prev, answers: nextAnswers }));
  }, []);

  const handleResetAnswers = useCallback(() => {
    setState((prev) => ({
      ...prev,
      answers: DEFAULT_PERSISTED_STATE.answers,
    }));
  }, []);

  const handleScoreChange = useCallback((expectedScore: number) => {
    setState((prev) => ({ ...prev, expectedScore }));
  }, []);

  const handleComboChange = useCallback((combo: ExamCombo) => {
    setState((prev) => ({ ...prev, combo }));
  }, []);

  const handleDigitalSkillChange = useCallback((digitalSkill: number) => {
    setState((prev) => ({ ...prev, digitalSkill }));
  }, []);

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 pt-28 pb-24 md:px-6">
      <header className="mb-6 flex flex-col gap-2">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)] px-3 py-1 text-xs font-semibold text-[var(--accent)]">
          <GraduationCap size={16} />
          <span>EduFit · Hướng nghiệp & Dự phóng đại học</span>
        </div>
        <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-[var(--fg)] sm:text-3xl">
          Định vị năng lực & Xác suất trúng tuyển
        </h1>
        <p className="max-w-2xl text-sm text-[var(--fg-muted)]">
          Kết hợp 60 tiêu chí Holland RIASEC, 24 nhóm ngành Thông tư 74/2026 và điểm chuẩn {schoolsData.length} trường đại học.
        </p>
      </header>

      <LiquidTabs
        tabs={tabs}
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as EduFitTabId)}
      >
        {activeTab === "national" && (
          <TabNationalSurvey
            riasecData={riasecData}
            schools={schoolsData}
            answers={state.answers}
            expectedScore={state.expectedScore}
            combo={state.combo}
            digitalSkill={state.digitalSkill}
            onAnswerChange={handleAnswerChange}
            onSetAllAnswers={handleSetAllAnswers}
            onResetAnswers={handleResetAnswers}
            onScoreChange={handleScoreChange}
            onComboChange={handleComboChange}
            onDigitalSkillChange={handleDigitalSkillChange}
          />
        )}

        {activeTab === "schools" && (
          <TabSchoolsForecast
            schools={schoolsData}
            expectedScore={state.expectedScore}
            combo={state.combo}
            onScoreChange={handleScoreChange}
            onComboChange={handleComboChange}
          />
        )}

        {activeTab === "methodology" && (
          <TabMethodology data={methodologyData} />
        )}
      </LiquidTabs>
    </main>
  );
}

export default EduFitPage;
