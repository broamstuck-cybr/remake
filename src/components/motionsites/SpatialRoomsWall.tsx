import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Atom, BookOpen, Code, Compass, Exam, GameController, Keyboard, Trophy } from "@phosphor-icons/react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import coursesData from "../../data/courses.json";
import type { RoomItem } from "../../types";

const ROOM_ICONS: Record<string, typeof Code> = {
  "python-course": BookOpen,
  "sim-lab": Atom,
  "code-lab": Code,
  "exam-room": Exam,
  "physics-arena": Trophy,
  "math-queen": GameController,
  "typing-king": Keyboard,
  "edufit-hub": Compass,
};

const TABS = ["TẤT CẢ", "HỌC TẬP", "LUYỆN TẬP", "ĐẤU TRƯỜNG"] as const;

/**
 * SpatialRoomsWall
 * Ported & adapted from MotionSites `spatial-closet`:
 * - Left: Featured Liquid Glass preview window with hanging pill category tabs
 * - Right: 2x4 angled 3D perspective glass tile wall (desktop) collapsing to clean 2-col/1-col grid on tablet/mobile
 * - Pop-out frontal liquid-glass card gliding out with spring physics on selection
 * - Pointer tilt via MotionValue (zero React re-renders per frame)
 */
export function SpatialRoomsWall() {
  const rooms = coursesData.rooms as RoomItem[];
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>("TẤT CẢ");
  const [selectedId, setSelectedId] = useState<string>(rooms[0]?.id ?? "python-course");
  const stageRef = useRef<HTMLDivElement>(null);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const smoothX = useSpring(px, { stiffness: 140, damping: 24 });
  const smoothY = useSpring(py, { stiffness: 140, damping: 24 });
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-4.5, 4.5]);
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [3.5, -3.5]);

  const filteredRooms = useMemo(
    () => (activeTab === "TẤT CẢ" ? rooms : rooms.filter((r) => r.group === activeTab)),
    [rooms, activeTab]
  );

  const activeRoom = useMemo(
    () => rooms.find((r) => r.id === selectedId) ?? filteredRooms[0] ?? rooms[0],
    [rooms, filteredRooms, selectedId]
  );

  const ActiveIcon = ROOM_ICONS[activeRoom.id] ?? Atom;

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || window.innerWidth < 1024) return;
    px.set((e.clientX - rect.left) / rect.width - 0.5);
    py.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const onLeave = () => {
    px.set(0);
    py.set(0);
  };

  return (
    <section
      ref={stageRef}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      aria-label="Không gian 8 phòng học tương tác"
      className="relative mx-auto w-full max-w-7xl py-6"
      style={{ perspective: "1400px" }}
    >
      {/* Hanging Glass Pill Tabs */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div role="tablist" aria-label="Nhóm phòng học" className="inline-flex flex-wrap gap-1.5 rounded-full border border-[var(--border-glass)] bg-[var(--surface-glass)] p-1.5 backdrop-blur-xl">
          {TABS.map((tab) => {
            const on = activeTab === tab;
            return (
              <button
                key={tab}
                role="tab"
                type="button"
                aria-selected={on}
                onClick={() => {
                  setActiveTab(tab);
                  const first = tab === "TẤT CẢ" ? rooms[0] : rooms.find((r) => r.group === tab);
                  if (first) setSelectedId(first.id);
                }}
                className={`min-h-[38px] rounded-full px-4 text-xs font-semibold tracking-wide whitespace-nowrap transition-colors ${
                  on ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>
        <span className="font-mono text-xs whitespace-nowrap text-[var(--fg-muted)] tabular-nums">
          {filteredRooms.length} phòng tương tác
        </span>
      </div>

      {/* 3D Spatial Stage */}
      <motion.div
        style={{ rotateX, rotateY, transformStyle: "preserve-3d" }}
        className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12"
      >
        {/* Featured Left Liquid Glass Window + Pop-out Frontal Card */}
        <div className="relative lg:col-span-5">
          <div className="glass-tray h-full">
            <div className="glass-core liquid-glass flex h-full flex-col justify-between p-6 md:p-8">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-3 py-1 font-mono text-[11px] font-semibold whitespace-nowrap text-[var(--accent)]">
                    {activeRoom.num} · {activeRoom.group}
                  </span>
                  <span className="font-mono text-xs whitespace-nowrap text-[var(--signal)]">{activeRoom.metric}</span>
                </div>

                <div className="mt-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-glass)] bg-[var(--accent-soft)] text-[var(--accent)]">
                  <ActiveIcon size={28} weight="light" />
                </div>

                <h2 className="font-display-serif mt-5 text-3xl font-semibold tracking-tight text-[var(--fg)] md:text-4xl">
                  {activeRoom.title}
                </h2>
                <p className="mt-3 max-w-[44ch] text-sm leading-relaxed text-[var(--fg-muted)] md:text-base">
                  {activeRoom.desc}
                </p>
              </div>

              {/* Pop-Out Frontal Card */}
              <motion.div
                key={activeRoom.id}
                initial={{ opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 280, damping: 24 }}
                className="mt-8 rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-raised)] p-4 shadow-xl"
                style={{ transform: "translateZ(26px)" }}
              >
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium text-[var(--fg-muted)]">Truy cập trực tiếp</div>
                    <div className="mt-0.5 text-sm font-semibold text-[var(--fg)]">{activeRoom.title}</div>
                  </div>
                  <Link to={activeRoom.route} className="btn-glass btn-glass-accent shrink-0">
                    Mở phòng
                    <ArrowUpRight size={16} weight="bold" />
                  </Link>
                </div>
              </motion.div>
            </div>
          </div>
        </div>

        {/* Right 2x4 Spatial Glass Tile Wall */}
        <div
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7"
          style={{ transform: "translateZ(10px)" }}
        >
          {filteredRooms.map((room) => {
            const Icon = ROOM_ICONS[room.id] ?? Atom;
            const isSelected = room.id === activeRoom.id;
            return (
              <motion.button
                key={room.id}
                type="button"
                onClick={() => setSelectedId(room.id)}
                whileHover={{ y: -3, scale: 1.015 }}
                whileTap={{ scale: 0.985 }}
                transition={{ type: "spring", stiffness: 360, damping: 26 }}
                aria-pressed={isSelected}
                className={`group relative flex flex-col justify-between rounded-2xl border p-5 text-left transition-colors ${
                  isSelected
                    ? "liquid-glass border-[var(--accent)] bg-[var(--surface-raised)]"
                    : "border-[var(--border-glass)] bg-[var(--surface-glass)] hover:border-[var(--accent)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-glass)] bg-[var(--surface)] text-[var(--accent)]">
                    <Icon size={20} weight="light" />
                  </span>
                  <span className="font-mono text-[11px] text-[var(--fg-dim)]">{room.num}</span>
                </div>
                <div className="mt-4">
                  <div className="text-base font-bold text-[var(--fg)]">{room.title}</div>
                  <div className="mt-1 text-xs text-[var(--fg-muted)]">{room.metric}</div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}
