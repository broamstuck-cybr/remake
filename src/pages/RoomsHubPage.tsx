import { useMemo } from "react";
import coursesData from "../data/courses.json";
import type { RoomItem } from "../types";
import { SpatialRoomsWall } from "../components/motionsites/SpatialRoomsWall";
import { PresenceCards } from "../components/pinui";
import { LineMaskReveal, TextScramble, WaveLetters } from "../components/sok";

export function RoomsHubPage() {
  const rooms = coursesData.rooms as RoomItem[];

  const quickSummary = useMemo(
    () =>
      rooms.map((r) => ({
        title: r.title,
        sub: r.desc,
        metric: r.metric,
        to: r.route,
      })),
    [rooms]
  );

  return (
    <main className="mx-auto w-full max-w-[1280px] space-y-12 px-4 pt-28 pb-24 md:px-6">
      {/* 1. Clean LineMaskReveal Intro */}
      <section aria-label="Giới thiệu 8 phòng học" className="glass-tray">
        <div className="glass-core liquid-glass p-6 md:p-10">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
            <TextScramble text="08 KHÔNG GIAN THỰC HÀNH" />
          </p>
          <h1 className="font-display-serif mt-3 text-3xl font-semibold tracking-tight text-[var(--fg)] sm:text-4xl lg:text-5xl">
            <LineMaskReveal
              lines={[
                "Tám không gian học tập,",
                "luyện tập và thi đấu trực tuyến.",
              ]}
            />
          </h1>
          <p className="mt-4 max-w-[58ch] text-sm leading-relaxed text-[var(--fg-muted)] md:text-base">
            Chọn từng phòng trên bảng kính 3D để xem thông tin chi tiết hoặc truy cập thẳng vào khu vực thực hành{" "}
            <WaveLetters text="trực tuyến" className="font-semibold text-[var(--accent)]" />.
          </p>
        </div>
      </section>

      {/* 2. SpatialRoomsWall (3D angled glass tile wall + pop-out room card) */}
      <SpatialRoomsWall />

      {/* 3. PresenceCards quick summary */}
      <section aria-label="Truy cập nhanh tất cả phòng" className="space-y-5">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--signal)]">
            Danh mục đầy đủ
          </p>
          <h2 className="font-display-serif mt-2 text-2xl font-semibold text-[var(--fg)] sm:text-3xl">
            Vào thẳng từng phòng
          </h2>
        </div>

        <PresenceCards items={quickSummary} />
      </section>
    </main>
  );
}

export default RoomsHubPage;
