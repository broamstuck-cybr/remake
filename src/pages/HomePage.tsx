import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Atom, Code, Compass, Planet } from "@phosphor-icons/react";
import coursesData from "../data/courses.json";
import copyData from "../data/copy.json";
import type { CourseLevel, RoomItem } from "../types";
import { SolarSystemBridge } from "../components/bridges/SolarSystemBridge";
import { InnovationGlassShell } from "../components/motionsites/InnovationGlassShell";
import {
  OdometerStats,
  OrbitHero,
  PresenceCards,
  SelectionList,
} from "../components/pinui";
import {
  GlowBorderCard,
  ScrollDrawRoute,
  StickyStackCards,
  WordFillParagraph,
} from "../components/sok";

const FEATURE_ICONS: Record<string, typeof Planet> = {
  "solar-3d": Planet,
  "physics-sims": Atom,
  "code-lab": Code,
  "edufit-ai": Compass,
};

const FEATURE_ROUTES: Record<string, string> = {
  "solar-3d": "/phong-mo-phong",
  "physics-sims": "/phong-mo-phong",
  "code-lab": "/phong-lab",
  "edufit-ai": "/edufit",
};

const BENTO_SPANS = [
  "lg:col-span-7 md:col-span-3",
  "lg:col-span-5 md:col-span-3",
  "lg:col-span-5 md:col-span-3",
  "lg:col-span-7 md:col-span-3",
];

const LEVEL_ROUTE_LABELS: Record<string, string> = {
  "/phong-lab?mode=scratch": "Scratch 3.0",
  "/vua-ban-phim": "Vua Bàn Phím",
  "/nu-hoang-toan-hoc": "Nữ Hoàng Toán",
  "/khoa-hoc/python": "Python 17 Bài",
  "/phong-mo-phong": "28 Mô Phỏng",
  "/dau-truong-vat-ly": "Vật Lý Vương",
  "/luyen-thi": "Luyện Thi",
  "/phong-thi": "Phòng Thi",
  "/edufit": "EduFit AI",
};

const FEATURE_ACCENTS: Record<string, { pill: string; badge: string; tint: string }> = {
  "solar-3d": {
    pill: "3D WebGL2",
    badge: "Thiên văn & Quỹ đạo",
    tint: "radial-gradient(90% 100% at 15% 15%, rgba(242,123,75,0.24), transparent 65%)",
  },
  "physics-sims": {
    pill: "28 Thí nghiệm",
    badge: "Vật lý Trực quan",
    tint: "radial-gradient(90% 100% at 85% 20%, rgba(71,181,255,0.24), transparent 65%)",
  },
  "code-lab": {
    pill: "Python + Scratch",
    badge: "Chạy WebAssembly",
    tint: "radial-gradient(90% 100% at 20% 85%, rgba(45,212,191,0.24), transparent 65%)",
  },
  "edufit-ai": {
    pill: "61 Trường ĐH",
    badge: "RIASEC · TT 74/2026",
    tint: "radial-gradient(90% 100% at 85% 80%, rgba(255,158,108,0.24), transparent 65%)",
  },
};

const STORY_CHAPTERS = [
  { id: "story-intro", num: "01", label: "Hệ sinh thái 3D" },
  { id: "story-levels", num: "02", label: "Lộ trình lớp" },
  { id: "story-rooms", num: "03", label: "Phòng thực hành" },
  { id: "story-mastery", num: "04", label: "Luyện thi & AI" },
  { id: "story-launch", num: "05", label: "Vào phòng học" },
] as const;

export function HomePage() {
  const levels = coursesData.levels as CourseLevel[];
  const rooms = coursesData.rooms as RoomItem[];
  const [selectedLevelId, setSelectedLevelId] = useState<string>(levels[2]?.id ?? "thpt");
  const [activeChapter, setActiveChapter] = useState<string>("story-intro");

  useEffect(() => {
    const elements = STORY_CHAPTERS.map((c) => document.getElementById(c.id)).filter(
      (el): el is HTMLElement => el !== null
    );
    if (!elements.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) {
          setActiveChapter(visible.target.id);
        }
      },
      { rootMargin: "-25% 0px -45% 0px", threshold: [0.15, 0.4, 0.7] }
    );

    elements.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const activeLevel = useMemo(
    () => levels.find((l) => l.id === selectedLevelId) ?? levels[0],
    [levels, selectedLevelId]
  );

  const selectionItems = useMemo(
    () =>
      levels.map((lv) => ({
        id: lv.id,
        label: lv.title,
        meta: lv.grade,
      })),
    [levels]
  );

  const routeStops = useMemo(
    () =>
      levels.map((lv, idx) => ({
        num: `0${idx + 1}`,
        title: `${lv.title} · ${lv.grade}`,
        detail: lv.focus,
      })),
    [levels]
  );

  const examStackItems = useMemo(
    () =>
      copyData.examSteps.map((s) => ({
        num: `BƯỚC 0${s.step}`,
        title: s.title,
        body: s.desc,
        badge: `0${s.step}/04`,
      })),
    []
  );

  const presenceItems = useMemo(
    () =>
      rooms.slice(0, 4).map((r) => ({
        title: r.title,
        sub: r.desc,
        metric: r.metric,
        to: r.route,
      })),
    [rooms]
  );

  const jumpToChapter = (id: string) => {
    setActiveChapter(id);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <main className="relative mx-auto w-full max-w-[1280px] space-y-20 px-4 pt-3 pb-24 md:px-6">
      {/* Floating Vertical Storytelling Chapter Rail */}
      <aside
        aria-label="Mục lục câu chuyện trang chủ"
        className="fixed top-1/2 right-4 z-30 hidden -translate-y-1/2 flex-col gap-1.5 rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)] p-2 shadow-xl backdrop-blur-xl xl:flex"
      >
        {STORY_CHAPTERS.map((chap) => {
          const on = activeChapter === chap.id;
          return (
            <button
              key={chap.id}
              type="button"
              onClick={() => jumpToChapter(chap.id)}
              aria-label={`${chap.num} ${chap.label}`}
              title={`${chap.num} · ${chap.label}`}
              className={`group relative flex h-8 w-8 items-center justify-center rounded-full font-mono text-[11px] font-bold transition-all ${
                on
                  ? "bg-[var(--accent)] text-[var(--accent-ink)] scale-105"
                  : "text-[var(--fg-muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--fg)]"
              }`}
            >
              {chap.num}
            </button>
          );
        })}
      </aside>

      {/* CHƯƠNG 01: Intro Hệ Sinh Thái 3D trung tâm + Đồng hồ quy mô */}
      <section id="story-intro" aria-label="Chương 1: Vũ trụ Hệ sinh thái" className="space-y-8">
        <div id="solar-stage" data-dog-poi="hero-solar">
          <OrbitHero
            stageFirst
            kicker="CHƯƠNG 01 · HỆ SINH THÁI TRUNG TÂM"
            headline={[
              { text: "Học", serif: true },
              { text: "Tương tác" },
              { text: "Mở", breakAfter: true },
              { text: "Tư duy" },
              { text: "Khoa học", serif: true },
            ]}
            ctaLabel="Vào phòng học"
            ctaTo="/phong-hoc"
          >
            <SolarSystemBridge />
          </OrbitHero>
        </div>

        <div data-dog-poi="odometer-stats">
          <OdometerStats
            items={[
              { label: "Mô phỏng Vật lý 3D", value: 28, suffix: "+" },
              { label: "Câu hỏi luyện thi chuẩn", value: 197 },
              { label: "Chương mục kiến thức", value: 57 },
              { label: "Trường ĐH đối chiếu EduFit", value: 61 },
            ]}
          />
        </div>
      </section>

      {/* CHƯƠNG 02: Định vị hành trình người học theo 3 cấp */}
      <section id="story-levels" aria-label="Chương 2: Lộ trình ba cấp học" className="glass-tray" data-dog-poi="levels-route">
        <div className="glass-core liquid-glass p-6 md:p-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
                  Chương 02 · Bạn đang ở chặng nào
                </p>
                <h2 className="font-display-serif mt-2 text-3xl font-semibold text-[var(--fg)]">
                  Từ khối lệnh đến Đại học
                </h2>
                <p className="mt-2 max-w-[42ch] text-sm leading-relaxed text-[var(--fg-muted)]">
                  Mỗi cấp lớp có bộ công cụ vừa sức: làm quen tư duy kéo thả, thực nghiệm trực quan rồi bứt phá luyện thi.
                </p>
              </div>

              <SelectionList
                items={selectionItems}
                selectedId={selectedLevelId}
                onSelect={setSelectedLevelId}
                label="Chọn cấp học"
              />

              <ScrollDrawRoute stops={routeStops} />
            </div>

            <div className="flex flex-col justify-between rounded-3xl border border-[var(--border-glass)] bg-[var(--surface-raised)] p-6 md:p-8 lg:col-span-7">
              <div>
                <span className="inline-flex rounded-full border border-[var(--border-glass)] bg-[var(--accent-soft)] px-3 py-1 font-mono text-xs font-semibold text-[var(--accent)]">
                  {activeLevel.grade} · {activeLevel.focus}
                </span>
                <h3 className="font-display-serif mt-4 text-3xl font-semibold text-[var(--fg)]">
                  {activeLevel.title}
                </h3>
                <p className="mt-3 max-w-[52ch] text-sm leading-relaxed text-[var(--fg-muted)] md:text-base">
                  {activeLevel.summary}
                </p>
              </div>

              <div className="mt-8 space-y-3 border-t border-[var(--border)] pt-6">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-dim)]">
                  Phòng học phù hợp
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {activeLevel.links.map((link) => (
                    <Link key={link} to={link} className="btn-glass btn-glass-accent">
                      {LEVEL_ROUTE_LABELS[link] ?? "Khám phá"}
                      <ArrowUpRight size={15} weight="bold" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CHƯƠNG 03: Trải nghiệm trực tiếp 4 phòng cốt lõi + Triết lý thực hành */}
      <section id="story-rooms" aria-label="Chương 3: Bốn trụ cột tương tác" className="space-y-8" data-dog-poi="bento-features">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
              Chương 03 · Chạm tay vào kiến thức
            </p>
            <h2 className="font-display-serif mt-2 text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl">
              Bốn phòng thực hành cốt lõi
            </h2>
          </div>
          <Link to="/phong-hoc" className="btn-glass">
            Xem 8 phòng
            <ArrowUpRight size={16} weight="bold" />
          </Link>
        </div>

        <div className="bento-grid-12">
          {copyData.homeFeatures.map((feat, idx) => {
            const Icon = FEATURE_ICONS[feat.id] ?? Atom;
            const route = FEATURE_ROUTES[feat.id] ?? "/phong-hoc";
            const accent = FEATURE_ACCENTS[feat.id] ?? FEATURE_ACCENTS["solar-3d"];
            return (
              <GlowBorderCard
                key={feat.id}
                className={`${BENTO_SPANS[idx] ?? "lg:col-span-6"} glass-refract-card group flex flex-col justify-between p-6 md:p-8`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-75 transition-opacity duration-300 group-hover:opacity-100"
                  style={{ background: accent.tint }}
                />

                <div
                  className="relative z-10 flex items-start justify-between gap-4"
                  style={{ transform: "translateZ(24px)" }}
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-glass)] bg-[var(--accent-soft)] text-[var(--accent)]">
                      <Icon size={24} weight="light" />
                    </span>
                    <span className="inline-flex items-center rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)] px-3 py-1 font-mono text-[11px] font-bold tracking-wider whitespace-nowrap text-[var(--accent)]">
                      {accent.pill}
                    </span>
                    <span className="hidden text-xs font-medium whitespace-nowrap text-[var(--fg-muted)] sm:inline">
                      {accent.badge}
                    </span>
                  </div>
                  <Link
                    to={route}
                    aria-label={`Mở ${feat.headline}`}
                    className="btn-icon-only shrink-0"
                  >
                    <ArrowUpRight size={18} weight="bold" />
                  </Link>
                </div>

                <div className="relative z-10 mt-8" style={{ transform: "translateZ(18px)" }}>
                  <h3 className="text-xl font-bold tracking-tight text-[var(--fg)] md:text-2xl">
                    {feat.headline}
                  </h3>
                  <p className="mt-2 max-w-[46ch] text-sm leading-relaxed text-[var(--fg-muted)]">
                    {feat.sub}
                  </p>
                </div>
              </GlowBorderCard>
            );
          })}
        </div>

        <WordFillParagraph
          kicker="Triết lý thực hành"
          text="Kiến thức *Vật lý* và *Tin học* trở nên rõ ràng khi học sinh tự tay thay đổi thông số, quan sát *đồ thị thực* và chạy mã nguồn ngay trên trình duyệt."
        />
      </section>

      {/* CHƯƠNG 04: Tăng tốc luyện thi & Định hướng tương lai */}
      <section id="story-mastery" aria-label="Chương 4: Luyện thi và định hướng" className="space-y-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 lg:sticky lg:top-24 lg:self-start">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--signal)]">
              Chương 04 · Luyện thi & Định hướng
            </p>
            <h2 className="font-display-serif mt-2 text-3xl font-semibold text-[var(--fg)] sm:text-4xl">
              Bốn bước ôn luyện chắc kiến thức
            </h2>
            <p className="mt-3 max-w-[42ch] text-sm leading-relaxed text-[var(--fg-muted)]">
              Chia nhỏ theo chương sách giáo khoa, chấm điểm tức thì và khoanh vùng phần cần ôn lại.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/luyen-thi" className="btn-glass btn-glass-accent">
                Vào luyện thi
                <ArrowUpRight size={16} weight="bold" />
              </Link>
              <Link to="/phong-thi" className="btn-glass">
                Làm đề ngay
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7">
            <StickyStackCards items={examStackItems} />
          </div>
        </div>

        <InnovationGlassShell
          kicker="Kiến trúc mở TeenSchools"
          headline={
            <>
              Học bằng <span className="italic text-[var(--accent)]">mô phỏng</span>, kiểm chứng bằng{" "}
              <span className="italic text-[var(--signal)]">dữ liệu</span>
            </>
          }
          leftTitle="Phòng Lab trên trình duyệt"
          leftBody="Chạy Python 3 qua WebAssembly và ghép khối Scratch trực tiếp mà không cần cài đặt phần mềm nặng."
          rightTitle="Hướng nghiệp EduFit AI"
          rightBody="Đối chiếu 60 tiêu chí RIASEC với 61 trường đại học và 170 ngành đào tạo theo ba vùng điểm chuẩn."
          cards={[
            {
              tag: "KHOA HỌC THỰC NGHIỆM",
              title: "36 video Vật lý Đời sống",
              desc: "Giải mã hiện tượng thực tế như sấm sét, quán tính, cộng hưởng âm học kèm ghi chú ôn tập.",
              to: "/vat-ly-doi-song",
            },
            {
              tag: "CỔNG HỌC VIÊN",
              title: "Theo dõi tiến độ & lớp học",
              desc: "Lưu lịch sử làm đề, bài Python đã xong, điểm đấu trường và danh sách bài tập theo lớp.",
              to: "/hoc-vien",
            },
          ]}
        />
      </section>

      {/* CHƯƠNG 05: Chọn phòng bắt đầu ngay */}
      <section id="story-launch" aria-label="Chương 5: Chọn phòng vào học" className="space-y-5" data-dog-poi="presence-rooms">
        <div id="rooms-wall" className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
              Chương 05 · Sẵn sàng khởi động
            </p>
            <h2 className="font-display-serif mt-2 text-3xl font-semibold text-[var(--fg)]">
              Chọn phòng bắt đầu ngay
            </h2>
          </div>
          <Link to="/phong-hoc" className="btn-glass">
            Tất cả 8 phòng
            <ArrowUpRight size={16} weight="bold" />
          </Link>
        </div>

        <PresenceCards items={presenceItems} />
      </section>
    </main>
  );
}

export default HomePage;
