import { useMemo, useState } from "react";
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

export function HomePage() {
  const levels = coursesData.levels as CourseLevel[];
  const rooms = coursesData.rooms as RoomItem[];
  const [selectedLevelId, setSelectedLevelId] = useState<string>(levels[2]?.id ?? "thpt");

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

  return (
    <main className="mx-auto w-full max-w-[1280px] space-y-16 px-4 pt-24 pb-24 md:px-6">
      {/* 1. Full-bleed Obsidian Liquid Glass Hero + SolarSystemBridge */}
      <div id="solar-stage" data-dog-poi="hero-solar">
        <OrbitHero
          kicker="TeenSchools · Nền tảng STEM & Hướng nghiệp"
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

      {/* 2. Rolling Digit Odometer Stats */}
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

      {/* 3. 12-Col Asymmetrical Bento Grid showcasing all 4 copy.homeFeatures */}
      <section aria-label="Bốn trụ cột tương tác" className="space-y-6" data-dog-poi="bento-features">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
              Hệ sinh thái học tập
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
            return (
              <GlowBorderCard
                key={feat.id}
                className={`${BENTO_SPANS[idx] ?? "lg:col-span-6"} flex flex-col justify-between p-6 md:p-8`}
              >
                <div className="flex items-start justify-between gap-4">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-glass)] bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Icon size={24} weight="light" />
                  </span>
                  <Link
                    to={route}
                    aria-label={`Mở ${feat.headline}`}
                    className="btn-icon-only"
                  >
                    <ArrowUpRight size={18} weight="bold" />
                  </Link>
                </div>

                <div className="mt-8">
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
      </section>

      {/* 4. ScrollDrawRoute + SelectionList (Tiểu học / THCS / THPT) */}
      <section aria-label="Lộ trình ba cấp học" className="glass-tray" data-dog-poi="levels-route">
        <div className="glass-core liquid-glass p-6 md:p-10">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-5">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
                  Lộ trình theo cấp lớp
                </p>
                <h2 className="font-display-serif mt-2 text-3xl font-semibold text-[var(--fg)]">
                  Từ khối lệnh đến Đại học
                </h2>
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

      {/* 5. StickyStackCards (4 bước Luyện thi) */}
      <section aria-label="Quy trình luyện thi 4 bước" className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--signal)]">
            Luyện thi có hệ thống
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
      </section>

      {/* 6. WordFillParagraph + InnovationGlassShell */}
      <WordFillParagraph
        kicker="Triết lý thực hành"
        text="Kiến thức *Vật lý* và *Tin học* trở nên rõ ràng khi học sinh tự tay thay đổi thông số, quan sát *đồ thị thực* và chạy mã nguồn ngay trên trình duyệt."
      />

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

      {/* 7. PresenceCards linking straight into learning rooms */}
      <section id="rooms-wall" aria-label="Truy cập nhanh phòng học" className="space-y-5" data-dog-poi="presence-rooms">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
              Phòng học trực tuyến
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
