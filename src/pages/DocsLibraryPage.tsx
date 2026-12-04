import { useMemo, useState } from "react";
import { DownloadSimple, FileText, MagnifyingGlass, X } from "@phosphor-icons/react";
import docsData from "../data/docs.json";
import copyData from "../data/copy.json";
import type { DocItem } from "../types";
import { Chips, FileBox, StorybookHero, type FileBoxFolder } from "../components/pinui";
import {
  FourStateBoundary,
  GlassModal,
  GlassStepper,
  GlassTiltCard,
  useToast,
} from "../components/sok";

const STUDY_STEPS = [
  { id: "round-1", label: "Vòng 1: Đọc khung lý thuyết" },
  { id: "round-2", label: "Vòng 2: Giải dạng trọng tâm" },
  { id: "round-3", label: "Vòng 3: Đối chiếu bẫy trắc nghiệm" },
];

const STEP_NOTES = [
  "Đọc nhanh sơ đồ công thức và điều kiện áp dụng trước khi làm bài tập.",
  "Chọn 5–10 câu tiêu biểu theo từng mức độ để kiểm tra khả năng vận dụng.",
  "Ghi chú lại lỗi sai thường gặp và ôn tập lại sau 48 giờ.",
];

const FOLDERS: FileBoxFolder[] = [
  { id: "all", label: "Tất cả tài liệu", color: "beige" },
  { id: "Toán học", label: "Toán học THPT", color: "orange" },
  { id: "Vật lý", label: "Vật lý Thực nghiệm", color: "green" },
  { id: "Tin học", label: "Tin học & Python", color: "pink" },
  { id: "Hướng nghiệp", label: "Hướng nghiệp EduFit", color: "green" },
];

export function DocsLibraryPage() {
  const docs = docsData as DocItem[];
  const { pushToast } = useToast();
  const [activeTopic, setActiveTopic] = useState<string>("all");
  const [activeGrade, setActiveGrade] = useState<string>("all");
  const [query, setQuery] = useState<string>("");
  const [studyStep, setStudyStep] = useState<number>(0);
  const [previewDoc, setPreviewDoc] = useState<DocItem | null>(null);
  const [downloadCounts, setDownloadCounts] = useState<Record<number, number>>(() => {
    const initial: Record<number, number> = {};
    for (const d of docs) initial[d.id] = d.downloads;
    return initial;
  });

  const gradeChips = useMemo(() => {
    const grades = Array.from(new Set(docs.map((d) => d.grade)));
    return [
      { id: "all", label: "Mọi khối", count: docs.length },
      ...grades.map((g) => ({
        id: g,
        label: g,
        count: docs.filter((d) => d.grade === g).length,
      })),
    ];
  }, [docs]);

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return docs.filter((d) => {
      const matchTopic = activeTopic === "all" || d.topic === activeTopic;
      const matchGrade = activeGrade === "all" || d.grade === activeGrade;
      const matchQuery =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.desc.toLowerCase().includes(q) ||
        d.topic.toLowerCase().includes(q);
      return matchTopic && matchGrade && matchQuery;
    });
  }, [docs, activeTopic, activeGrade, query]);

  const handleDownload = (doc: DocItem) => {
    setDownloadCounts((prev) => ({
      ...prev,
      [doc.id]: (prev[doc.id] ?? doc.downloads) + 1,
    }));
    pushToast("Đã ghi nhận lượt tải", doc.title, "success");
  };

  const resetFilters = () => {
    setActiveTopic("all");
    setActiveGrade("all");
    setQuery("");
  };

  return (
    <main className="mx-auto w-full max-w-[1280px] space-y-10 px-4 pt-28 pb-24 md:px-6">
      {/* 1. StorybookHero */}
      <StorybookHero
        kicker="Thư viện học liệu số"
        title="Kho tài liệu chuyên đề"
        subtitle="Toàn bộ 11 bộ chuyên đề Toán, Vật lý, Tin học Python và Hướng nghiệp chuẩn GDPT 2018."
      >
        <div className="relative w-full sm:w-72">
          <MagnifyingGlass
            size={16}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--fg-dim)]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm chuyên đề..."
            aria-label="Tìm tài liệu"
            className="glass-input !pr-10 !pl-10"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Xoá từ khóa"
              className="btn-icon-only !absolute top-1/2 right-1.5 !h-8 !w-8 !min-h-[32px] !min-w-[32px] -translate-y-1/2"
            >
              <X size={14} weight="bold" />
            </button>
          )}
        </div>
      </StorybookHero>

      {/* 2. FileBox (3D oblique interactive folder box) + GlassStepper (3-round study method) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <FileBox
            folders={FOLDERS}
            activeId={activeTopic}
            onSelectFolder={setActiveTopic}
          />
        </div>

        <div className="liquid-glass flex flex-col justify-between rounded-3xl p-6 lg:col-span-5">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--signal)]">
              Phương pháp 3 vòng
            </p>
            <h2 className="mt-2 text-lg font-bold text-[var(--fg)]">
              Cách khai thác tài liệu hiệu quả
            </h2>
            <div className="mt-4">
              <GlassStepper
                steps={STUDY_STEPS}
                activeIndex={studyStep}
                onStepClick={setStudyStep}
              />
            </div>
          </div>

          <p className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm leading-relaxed text-[var(--fg-muted)]">
            {STEP_NOTES[studyStep]}
          </p>
        </div>
      </section>

      {/* 3. Grade Filter Chips */}
      <section aria-label="Lọc theo khối lớp" className="flex flex-wrap items-center justify-between gap-3">
        <Chips items={gradeChips} value={activeGrade} onChange={setActiveGrade} ariaLabel="Khối lớp" />
        <span className="font-mono text-xs text-[var(--fg-muted)] tabular-nums">
          {filteredDocs.length}/{docs.length} tài liệu
        </span>
      </section>

      {/* 4. All 11 real documents from docs.json */}
      <FourStateBoundary
        empty={filteredDocs.length === 0}
        emptyTitle={copyData.states.empty_filter.title}
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredDocs.map((doc) => {
            const count = downloadCounts[doc.id] ?? doc.downloads;
            return (
              <GlassTiltCard
                key={doc.id}
                className="flex h-full flex-col justify-between rounded-3xl p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full border border-[var(--border-glass)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent)]">
                      {doc.topic}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--fg-dim)]">
                      {doc.grade} · {doc.format}
                    </span>
                  </div>

                  <h3 className="mt-4 text-lg font-bold leading-snug text-[var(--fg)]">
                    {doc.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--fg-muted)]">
                    {doc.desc}
                  </p>
                </div>

                <div className="mt-6 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-4">
                  <div className="font-mono text-[11px] text-[var(--fg-muted)] tabular-nums">
                    {doc.size} · {count.toLocaleString("vi-VN")} lượt
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc(doc)}
                      className="btn-glass !min-h-[38px] !px-3.5 !py-1.5 text-xs"
                    >
                      Xem trước
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(doc)}
                      aria-label={`Tải ${doc.title}`}
                      className="btn-icon-only !h-9 !w-9 !min-h-[36px] !min-w-[36px]"
                    >
                      <DownloadSimple size={16} weight="bold" />
                    </button>
                  </div>
                </div>
              </GlassTiltCard>
            );
          })}
        </div>
      </FourStateBoundary>

      {filteredDocs.length === 0 && (
        <div className="flex justify-center">
          <button type="button" onClick={resetFilters} className="btn-glass btn-glass-accent">
            {copyData.states.empty_filter.cta}
          </button>
        </div>
      )}

      {/* 5. GlassModal document outline preview & local download */}
      <GlassModal
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title ?? ""}
        subtitle={
          previewDoc
            ? `${previewDoc.topic} · ${previewDoc.grade} · ${previewDoc.format} (${previewDoc.size})`
            : undefined
        }
      >
        {previewDoc && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <FileText size={24} className="mt-0.5 shrink-0 text-[var(--accent)]" />
              <p className="text-sm leading-relaxed text-[var(--fg-muted)]">{previewDoc.desc}</p>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-dim)]">
                Cấu trúc tài liệu
              </p>
              <ul className="space-y-2 text-xs text-[var(--fg)]">
                <li className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5">
                  Phần 1 · Tóm tắt hệ thống kiến thức & công thức cốt lõi
                </li>
                <li className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5">
                  Phần 2 · Phân dạng bài tập mẫu kèm hướng dẫn giải chi tiết
                </li>
                <li className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5">
                  Phần 3 · Bộ câu hỏi tự luyện theo mức độ & đáp án đối chiếu
                </li>
              </ul>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[var(--border)] pt-4">
              <span className="font-mono text-xs text-[var(--signal)] tabular-nums">
                {(downloadCounts[previewDoc.id] ?? previewDoc.downloads).toLocaleString("vi-VN")} lượt tải
              </span>
              <button
                type="button"
                onClick={() => handleDownload(previewDoc)}
                className="btn-glass btn-glass-accent"
              >
                <DownloadSimple size={16} weight="bold" />
                Tải tài liệu
              </button>
            </div>
          </div>
        )}
      </GlassModal>
    </main>
  );
}

export default DocsLibraryPage;
