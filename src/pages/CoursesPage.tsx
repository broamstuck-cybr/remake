import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CheckCircle, Clock } from "@phosphor-icons/react";
import coursesData from "../data/courses.json";
import type { CourseItem } from "../types";
import { PrismaCourseTheater } from "../components/motionsites/PrismaCourseTheater";
import { SmartTrackCards, StorybookHero, SwapCard } from "../components/pinui";
import { GlassAccordion, GlassTiltCard, MarkerHighlight } from "../components/sok";

export function CoursesPage() {
  const courses = coursesData.courses as CourseItem[];

  const theaterCards = useMemo(
    () =>
      courses.slice(0, 4).map((c) => ({
        num: c.num,
        title: c.title,
        summary: c.summary,
        checklist: c.highlights,
        to: c.route,
        cta: "Vào học",
      })),
    [courses]
  );

  const syllabusAccordionItems = useMemo(
    () =>
      courses.map((c) => ({
        id: c.id,
        title: `${c.num} · ${c.title}`,
        meta: `${c.level} · ${c.hours}`,
        content: (
          <div className="space-y-3">
            <p className="text-sm text-[var(--fg-muted)]">{c.summary}</p>
            <ul className="space-y-1.5">
              {c.syllabus.map((line) => (
                <li key={line} className="flex items-start gap-2 text-xs text-[var(--fg)]">
                  <CheckCircle size={15} className="mt-0.5 shrink-0 text-[var(--signal)]" weight="fill" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <Link to={c.route} className="btn-glass btn-glass-accent">
                Mở khóa học
                <ArrowUpRight size={15} weight="bold" />
              </Link>
            </div>
          </div>
        ),
      })),
    [courses]
  );

  return (
    <main className="mx-auto w-full max-w-[1280px] space-y-14 px-4 pt-28 pb-24 md:px-6">
      {/* 1. StorybookHero */}
      <StorybookHero
        kicker="Chương trình chuẩn GDPT 2018"
        title="Sáu khóa học thực hành cốt lõi"
        subtitle="Kết hợp lý thuyết trọng tâm, bài tập phân tầng và phòng thí nghiệm trực tiếp trên trình duyệt."
      >
        <Link to="/phong-hoc" className="btn-glass btn-glass-accent">
          Vào phòng học
          <ArrowUpRight size={16} weight="bold" />
        </Link>
      </StorybookHero>

      {/* 2. PrismaCourseTheater (4 featured programs with checklists) */}
      <PrismaCourseTheater
        kicker="Chương trình tiêu biểu"
        title="Bốn lộ trình trọng tâm"
        narrative="Mỗi khóa học đều gắn với phòng thực hành tương tác: viết mã Python 3, giải đề Toán 8+, kéo thả thí nghiệm Vật lý và rèn tư duy giải thuật."
        cards={theaterCards}
      />

      {/* 3. All 6 Courses with SwapCard & GlassTiltCard */}
      <section aria-label="Danh sách 6 khóa học" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
              Chạm thẻ để xem đề cương nhanh
            </p>
            <h2 className="font-display-serif mt-2 text-3xl font-semibold text-[var(--fg)]">
              Toàn bộ <MarkerHighlight>6 khóa học</MarkerHighlight>
            </h2>
          </div>
          <span className="font-mono text-xs text-[var(--fg-muted)] tabular-nums">
            {courses.length} khóa học
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <GlassTiltCard key={course.id} className="rounded-3xl">
              <SwapCard
                className="h-full min-h-[300px]"
                front={
                  <div className="flex h-full min-h-[258px] flex-col justify-between pr-8">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-[var(--border-glass)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[11px] font-bold whitespace-nowrap text-[var(--accent)] tabular-nums">
                          {course.num}
                        </span>
                        <span className="rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap text-[var(--signal)]">
                          {course.tag}
                        </span>
                      </div>

                      <h3 className="mt-4 text-xl font-bold tracking-tight text-[var(--fg)]">
                        {course.title}
                      </h3>
                      <p className="mt-1 font-mono text-xs text-[var(--fg-dim)]">{course.level}</p>
                      <p className="mt-3 text-sm leading-relaxed text-[var(--fg-muted)]">
                        {course.summary}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-4">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs whitespace-nowrap text-[var(--fg-muted)]">
                        <Clock size={14} className="shrink-0" />
                        {course.hours}
                      </span>
                      <Link
                        to={course.route}
                        onClick={(e) => e.stopPropagation()}
                        className="btn-glass !min-h-[36px] !px-3.5 !py-1.5 text-xs"
                      >
                        Mở khóa
                        <ArrowUpRight size={14} weight="bold" />
                      </Link>
                    </div>
                  </div>
                }
                back={
                  <div className="flex h-full min-h-[258px] flex-col justify-between pr-8">
                    <div>
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                        Điểm nổi bật · {course.title}
                      </p>
                      <ul className="mt-3 space-y-2.5">
                        {course.highlights.map((item) => (
                          <li key={item} className="flex items-start gap-2 text-xs leading-relaxed text-[var(--fg)]">
                            <CheckCircle size={15} className="mt-0.5 shrink-0 text-[var(--signal)]" weight="fill" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-5 border-t border-[var(--border)] pt-4">
                      <Link
                        to={course.route}
                        onClick={(e) => e.stopPropagation()}
                        className="btn-glass btn-glass-accent w-full justify-center"
                      >
                        Vào học ngay
                        <ArrowUpRight size={15} weight="bold" />
                      </Link>
                    </div>
                  </div>
                }
              />
            </GlassTiltCard>
          ))}
        </div>
      </section>

      {/* 4. Expandable Syllabus Drawers (GlassAccordion) */}
      <section aria-label="Đề cương chi tiết từng khóa" className="space-y-5">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--signal)]">
            Đề cương chi tiết
          </p>
          <h2 className="font-display-serif mt-2 text-3xl font-semibold text-[var(--fg)]">
            Nội dung từng chương mục
          </h2>
        </div>

        <GlassAccordion items={syllabusAccordionItems} defaultOpenId={courses[0]?.id ?? null} />
      </section>

      {/* 5. Grade-Level Goal Tracks (SmartTrackCards) */}
      <SmartTrackCards
        title="Chọn mục tiêu theo bậc học"
        tracks={coursesData.levels.map((lvl, idx) => ({
          badge: lvl.grade,
          title: lvl.title,
          target: lvl.focus,
          bullets: [lvl.summary],
          to: lvl.links[0] ?? "/phong-hoc",
          cta: "Mở lộ trình",
          featured: idx === 2,
        }))}
      />
    </main>
  );
}

export default CoursesPage;
