import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Atom,
  BookOpen,
  Code,
  Compass,
  Exam,
  House,
  List,
  MagnifyingGlass,
  PawPrint,
} from "@phosphor-icons/react";
import { motion } from "motion/react";
import { getCorgiVisible, setCorgiVisible } from "../../lib/storage";
import { ThemeSwitch } from "../pinui/ThemeSwitch";

/**
 * Ported & adapted from ThreeUI `animated-top-dock/glass`:
 * Floating proximity-scaled liquid-glass dock with quick room navigation,
 * Corgi mascot visibility toggle, ⌘K search trigger, and ThemeSwitch.
 * Serves both standalone or embedded inside LunaNavbar's 4-second auto-collapse state.
 */
export interface ThreeUIDockProps {
  onOpenSearch?: () => void;
  embedded?: boolean;
  onExpandNav?: () => void;
}

const DOCK_LINKS = [
  { to: "/", label: "Trang chủ", icon: House },
  { to: "/khoa-hoc/python", label: "Python 10", icon: BookOpen },
  { to: "/phong-mo-phong", label: "Mô phỏng", icon: Atom },
  { to: "/phong-lab", label: "Lab Code", icon: Code },
  { to: "/phong-thi", label: "Phòng thi", icon: Exam },
  { to: "/edufit", label: "EduFit", icon: Compass },
] as const;

export function ThreeUIDock({ onOpenSearch, embedded = false, onExpandNav }: ThreeUIDockProps) {
  const location = useLocation();
  const [corgiOn, setCorgiOn] = useState<boolean>(() => getCorgiVisible());
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    const onToggle = (e: Event) => {
      const detail = (e as CustomEvent<{ visible: boolean }>).detail;
      if (typeof detail?.visible === "boolean") setCorgiOn(detail.visible);
    };
    window.addEventListener("ts:corgi-toggle", onToggle);
    return () => window.removeEventListener("ts:corgi-toggle", onToggle);
  }, []);

  const toggleCorgi = () => {
    const next = !corgiOn;
    setCorgiOn(next);
    setCorgiVisible(next);
  };

  const triggerSearch = () => {
    if (onOpenSearch) onOpenSearch();
    else window.dispatchEvent(new CustomEvent("ts:open-search"));
  };

  const innerDock = (
    <div
      onMouseLeave={() => setHoveredIdx(null)}
      className={
        embedded
          ? "pointer-events-auto flex max-w-full items-center gap-0.5 sm:gap-1 px-1"
          : "liquid-glass pointer-events-auto flex max-w-full items-center gap-0.5 sm:gap-1 overflow-x-auto rounded-full px-2 py-1 sm:px-2.5 sm:py-1.5 shadow-2xl"
      }
    >
      {DOCK_LINKS.map((item, i) => {
        const Icon = item.icon;
        const active =
          item.to === "/"
            ? location.pathname === "/"
            : location.pathname.startsWith(item.to);
        const dist = hoveredIdx === null ? 9 : Math.abs(hoveredIdx - i);
        const scale = dist === 0 ? 1.18 : dist === 1 ? 1.07 : 1;

        return (
          <motion.div
            key={item.to}
            onMouseEnter={() => setHoveredIdx(i)}
            animate={{ scale, y: dist === 0 ? -2 : 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
          >
            <Link
              to={item.to}
              aria-label={item.label}
              title={item.label}
              className={`inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full transition-colors ${
                active
                  ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                  : "text-[var(--fg-muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--fg)]"
              }`}
            >
              <Icon size={17} weight={active ? "fill" : "regular"} />
            </Link>
          </motion.div>
        );
      })}

      <span aria-hidden="true" className="mx-0.5 sm:mx-1 h-5 w-px bg-[var(--border-glass)]" />

      <button
        type="button"
        onClick={triggerSearch}
        aria-label="Tìm kiếm (⌘K)"
        title="Tìm kiếm (⌘K)"
        className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--fg)]"
      >
        <MagnifyingGlass size={17} />
      </button>

      <button
        type="button"
        onClick={toggleCorgi}
        aria-pressed={corgiOn}
        aria-label={corgiOn ? "Ẩn linh vật Corgi" : "Hiện linh vật Corgi"}
        title={corgiOn ? "Ẩn Corgi" : "Hiện Corgi"}
        className={`inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full transition-colors ${
          corgiOn
            ? "bg-[var(--signal-soft)] text-[var(--signal)]"
            : "text-[var(--fg-muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--fg)]"
        }`}
      >
        <PawPrint size={17} weight={corgiOn ? "fill" : "regular"} />
      </button>

      <ThemeSwitch />

      {embedded && onExpandNav && (
        <button
          type="button"
          onClick={onExpandNav}
          aria-label="Mở rộng thanh điều hướng"
          title="Mở rộng thanh điều hướng"
          className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-raised)] hover:text-[var(--fg)] lg:hidden"
        >
          <List size={17} />
        </button>
      )}
    </div>
  );

  if (embedded) return innerDock;

  return (
    <aside
      aria-label="Thanh công cụ nổi nhanh"
      className="pointer-events-none fixed inset-x-0 top-3 z-40 flex justify-center px-2"
    >
      {innerDock}
    </aside>
  );
}

export default ThreeUIDock;
