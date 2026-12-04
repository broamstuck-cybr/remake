import { useMemo, useState } from "react";
import { Envelope, Phone } from "@phosphor-icons/react";
import founderData from "../data/founder.json";
import { InnovationGlassShell } from "../components/motionsites/InnovationGlassShell";
import { GlassStepper, WordFillParagraph } from "../components/sok";

export function FounderPage() {
  const [activeMilestone, setActiveMilestone] = useState(0);

  const stepperSteps = useMemo(
    () =>
      founderData.milestones.map((m, idx) => ({
        id: `ms-${idx}`,
        label: m.year,
      })),
    []
  );

  const currentMilestone = founderData.milestones[activeMilestone] ?? founderData.milestones[0];

  return (
    <main className="mx-auto w-full max-w-[1280px] space-y-12 px-4 pt-28 pb-24 md:px-6">
      {/* 1. InnovationGlassShell */}
      <InnovationGlassShell
        asHero
        kicker={founderData.role}
        headline={
          <>
            {founderData.name} — <span className="italic text-[var(--accent)]">Kiến trúc</span> học tập{" "}
            <span className="italic text-[var(--signal)]">trực quan</span>
          </>
        }
        leftTitle="Sứ mệnh giảng dạy"
        leftBody={founderData.summary}
        rightTitle="Chỉ số đồng hành"
        rightBody={founderData.stats.map((s) => `${s.label}: ${s.value}`).join(" · ")}
        cards={[
          {
            tag: "CỘNG ĐỒNG HỌC TẬP",
            title: "TeenSchools Việt Nam",
            desc: "Kết nối tài liệu, phòng thi thử và mô phỏng khoa học cho học sinh cả nước.",
            to: "/phong-hoc",
          },
          {
            tag: "THỰC NGHIỆM ĐỜI SỐNG",
            title: "36 video Vật lý quanh ta",
            desc: "Kho video ngắn giải mã hiện tượng thực tế gắn với chương trình GDPT 2018.",
            to: "/vat-ly-doi-song",
          },
        ]}
      />

      {/* 2. WordFillParagraph */}
      <WordFillParagraph
        kicker="Quan điểm giáo dục"
        text="Mỗi bài giảng *Vật lý* hay *Python* đều bắt đầu từ một câu hỏi thực tế, để học sinh tự thử nghiệm và hiểu *bản chất* trước khi ghi nhớ công thức."
      />

      {/* 3. GlassStepper Milestones */}
      <section aria-label="Các cột mốc phát triển" className="liquid-glass rounded-3xl p-6 md:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-4 lg:max-w-md">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
              Hành trình 2006–2026
            </p>
            <h2 className="font-display-serif text-3xl font-semibold text-[var(--fg)]">
              Các cột mốc xây dựng nền tảng
            </h2>
            <GlassStepper
              steps={stepperSteps}
              activeIndex={activeMilestone}
              onStepClick={setActiveMilestone}
            />
          </div>

          <div className="flex-1 rounded-3xl border border-[var(--border-glass)] bg-[var(--surface-raised)] p-6 md:p-8">
            <span className="font-mono text-xs font-bold text-[var(--signal)]">
              {currentMilestone.year}
            </span>
            <h3 className="mt-2 text-2xl font-bold text-[var(--fg)]">
              {currentMilestone.title}
            </h3>
            <p className="mt-3 max-w-[54ch] text-sm leading-relaxed text-[var(--fg-muted)] md:text-base">
              {currentMilestone.detail}
            </p>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-[var(--border)] pt-5">
              <a
                href={`tel:${founderData.contact.phone.replace(/\s+/g, "")}`}
                className="btn-glass"
              >
                <Phone size={16} />
                {founderData.contact.phone}
              </a>
              <a
                href={`mailto:${founderData.contact.email}`}
                className="btn-glass"
              >
                <Envelope size={16} />
                {founderData.contact.email}
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default FounderPage;
