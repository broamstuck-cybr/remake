import { useMemo, useState } from "react";
import { ArrowUpRight, MagnifyingGlass, Play, X } from "@phosphor-icons/react";
import articlesData from "../data/articles.json";
import copyData from "../data/copy.json";
import { PlanetaryRefractionStage } from "../components/motionsites/PlanetaryRefractionStage";
import { Chips } from "../components/pinui";
import {
  FourStateBoundary,
  GlassModal,
  GlassTiltCard,
  QuoteShareReader,
  StaggerRevealGrid,
} from "../components/sok";

interface PhysicsArticle {
  id: number;
  title: string;
  category: string;
  desc: string;
  duration: string;
  video: string;
  cover: string;
}

export function PhysicsLifePage() {
  const articles = articlesData as PhysicsArticle[];
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState<string>("");
  const [selected, setSelected] = useState<PhysicsArticle | null>(null);

  const chipItems = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of articles) {
      counts.set(a.category, (counts.get(a.category) ?? 0) + 1);
    }
    return [
      { id: "all", label: "Tất cả", count: articles.length },
      ...Array.from(counts.entries()).map(([cat, count]) => ({
        id: cat,
        label: cat,
        count,
      })),
    ];
  }, [articles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      const matchCat = category === "all" || a.category === category;
      const matchQuery =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.desc.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [articles, category, query]);

  const resetFilters = () => {
    setCategory("all");
    setQuery("");
  };

  return (
    <main className="mx-auto w-full max-w-[1280px] space-y-10 px-4 pt-28 pb-24 md:px-6">
      {/* 1. PlanetaryRefractionStage Header */}
      <PlanetaryRefractionStage
        kicker="Chuyên mục thực nghiệm"
        badge={`${articles.length} video hiện tượng`}
        title="Vật lý & Đời sống"
        subtitle="Giải thích các hiện tượng quen thuộc quanh ta qua video ngắn, thí nghiệm trực quan và ghi chú ôn tập."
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
            placeholder="Tìm hiện tượng vật lý..."
            aria-label="Tìm video vật lý đời sống"
            className="glass-input !pr-10 !pl-10"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Xoá từ khóa tìm kiếm"
              className="btn-icon-only !absolute top-1/2 right-1.5 !h-8 !w-8 !min-h-[32px] !min-w-[32px] -translate-y-1/2"
            >
              <X size={14} weight="bold" />
            </button>
          )}
        </div>
      </PlanetaryRefractionStage>

      {/* 2. Category Chips (6 categories + Tất cả) */}
      <section aria-label="Lọc theo chủ đề" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Chips items={chipItems} value={category} onChange={setCategory} ariaLabel="Chủ đề Vật lý đời sống" />
          <span className="font-mono text-xs text-[var(--fg-muted)] tabular-nums">
            {filtered.length}/{articles.length} video
          </span>
        </div>
      </section>

      {/* 3. StaggerRevealGrid of all 36 articles + FourStateBoundary */}
      <FourStateBoundary
        empty={filtered.length === 0}
        emptyTitle={copyData.states.empty_filter.title}
      >
        <StaggerRevealGrid className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((article) => (
            <GlassTiltCard
              key={article.id}
              onClick={() => setSelected(article)}
              className="group flex h-full flex-col overflow-hidden rounded-3xl p-4"
            >
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-elevated)]">
                <img
                  src={`./${article.cover}`}
                  alt={article.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent"
                />
                <span className="absolute top-2.5 left-2.5 rounded-full border border-white/20 bg-black/55 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-md">
                  {article.category}
                </span>
                {article.duration && (
                  <span className="absolute right-2.5 bottom-2.5 rounded-full border border-white/20 bg-black/60 px-2 py-0.5 font-mono text-[10px] font-semibold text-white tabular-nums backdrop-blur-md">
                    {article.duration}
                  </span>
                )}
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 left-1/2 inline-flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/55 text-white backdrop-blur-md transition-transform duration-300 group-hover:scale-110 group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-ink)]"
                >
                  <Play size={20} weight="fill" />
                </span>
              </div>

              <div className="mt-4 flex flex-1 flex-col justify-between px-1 pb-1">
                <div>
                  <h2 className="line-clamp-2 text-base font-bold leading-snug text-[var(--fg)]">
                    {article.title}
                  </h2>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[var(--fg-muted)]">
                    {article.desc}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3">
                  <span className="font-mono text-[11px] font-semibold text-[var(--accent)]">
                    Xem video
                  </span>
                  <ArrowUpRight size={15} className="text-[var(--fg-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent)]" />
                </div>
              </div>
            </GlassTiltCard>
          ))}
        </StaggerRevealGrid>
      </FourStateBoundary>

      {filtered.length === 0 && (
        <div className="flex justify-center">
          <button type="button" onClick={resetFilters} className="btn-glass btn-glass-accent">
            {copyData.states.empty_filter.cta}
          </button>
        </div>
      )}

      {/* 4. GlassModal with embedded Facebook Reel iframe ONLY on click + QuoteShareReader */}
      <GlassModal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title ?? ""}
        subtitle={selected ? `${selected.category}${selected.duration ? ` · ${selected.duration}` : ""}` : undefined}
        maxWidthClass="max-w-3xl"
      >
        {selected && (
          <div className="space-y-5">
            <div className="overflow-hidden rounded-2xl border border-[var(--border-glass)] bg-black">
              <iframe
                title={selected.title}
                src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(selected.video)}&show_text=false&width=560`}
                className="aspect-video w-full border-0"
                allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
              <p className="text-xs text-[var(--fg-muted)]">
                Nếu trình duyệt chặn khung phát nhúng, bạn có thể mở trực tiếp video gốc.
              </p>
              <a
                href={selected.video}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-glass btn-glass-accent shrink-0"
              >
                Mở video gốc
                <ArrowUpRight size={15} weight="bold" />
              </a>
            </div>

            <QuoteShareReader
              quote={selected.desc}
              author={`Chuyên mục ${selected.category} · TeenSchools`}
            />
          </div>
        )}
      </GlassModal>
    </main>
  );
}

export default PhysicsLifePage;
