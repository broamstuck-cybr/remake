import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Atom,
  BookBookmark,
  BookOpen,
  CaretDown,
  Code,
  Compass,
  Exam,
  FolderOpen,
  GameController,
  GraduationCap,
  Keyboard,
  List,
  MagnifyingGlass,
  Trophy,
  UserCircle,
  X,
} from "@phosphor-icons/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { getStudentSession, type StudentSession } from "../../lib/storage";
import { ThreeUIDock } from "../sok/ThreeUIDock";
import { ThemeSwitch } from "./ThemeSwitch";

/**
 * CodeFronts `dynamic-island-navigation` + `visionos-glass-navbar` unified with PinUI `LunaNavbar`:
 * - Single continuous Dynamic Island shell smoothly morphing width/radius after 4s idle (zero unmount jerk)
 * - Clean 6-item main nav merging Khoá học + Luyện thi + Kho tài liệu under "Học tập" hover dropdown
 * - Zero text wrapping across all nav links & action pills (`whitespace-nowrap`)
 */
export interface LunaNavbarProps {
  onOpenSearch?: () => void;
}

const PRIMARY_LINKS = [
  { label: "Trang chủ", to: "/" },
  { label: "Đời sống", to: "/vat-ly-doi-song" },
  { label: "EduFit", to: "/edufit" },
  { label: "Tác giả", to: "/tac-gia" },
] as const;

const STUDY_GROUPS = [
  {
    group: "Khoá học",
    to: "/khoa-hoc",
    icon: GraduationCap,
    items: [
      { label: "6 Khoá GDPT 2018", desc: "Toán, Lý, Python, STEM cốt lõi", to: "/khoa-hoc", icon: GraduationCap },
      { label: "Python 17 Bài", desc: "5 chương lý thuyết & thực hành", to: "/khoa-hoc/python", icon: BookOpen },
    ],
  },
  {
    group: "Luyện thi",
    to: "/luyen-thi",
    icon: Exam,
    items: [
      { label: "Lộ trình Luyện thi", desc: "15 đề thi · 57 chuyên đề GDPT", to: "/luyen-thi", icon: BookBookmark },
      { label: "Phòng Thi 197 Câu", desc: "Làm đề bấm giờ & chấm tức thì", to: "/phong-thi", icon: Exam },
    ],
  },
  {
    group: "Tài liệu",
    to: "/kho-tai-lieu",
    icon: FolderOpen,
    items: [
      { label: "Kho 11 Chuyên Đề", desc: "Toán, Vật lý, Tin học & Hướng nghiệp", to: "/kho-tai-lieu", icon: FolderOpen },
    ],
  },
] as const;

const ROOM_CATEGORIES = [
  { label: "Python Lớp 10", desc: "17 bài học GDPT 2018 & thực hành", to: "/khoa-hoc/python", icon: BookOpen },
  { label: "Phòng Mô Phỏng", desc: "28 thí nghiệm Vật lí tương tác", to: "/phong-mo-phong", icon: Atom },
  { label: "Phòng Lab Code", desc: "Python 3 & Scratch trực tuyến", to: "/phong-lab", icon: Code },
  { label: "Phòng Thi 197 Câu", desc: "Trắc nghiệm Toán & Vật lí 10–12", to: "/phong-thi", icon: Exam },
  { label: "Đấu Trường Vật Lí", desc: "100 câu hỏi + 3 quyền trợ giúp", to: "/dau-truong-vat-ly", icon: Trophy },
  { label: "Nữ Hoàng Toán Học", desc: "135 thử thách Toán THPT", to: "/nu-hoang-toan-hoc", icon: GameController },
  { label: "Vua Bàn Phím", desc: "16 bài luyện gõ chuẩn 10 ngón", to: "/vua-ban-phim", icon: Keyboard },
  { label: "Tất cả 8 Phòng", desc: "Không gian kính 3D tổng hợp", to: "/phong-hoc", icon: Compass },
] as const;

function BrandMark() {
  return (
    <svg viewBox="0 0 36 36" width="20" height="20" aria-hidden="true" className="shrink-0">
      <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <ellipse cx="18" cy="18" rx="14" ry="5.5" transform="rotate(-24 18 18)" fill="none" stroke="var(--accent)" strokeWidth="2" />
      <circle cx="18" cy="18" r="3.4" fill="var(--accent)" />
    </svg>
  );
}

type OpenMenu = "rooms" | "study" | null;

export function LunaNavbar({ onOpenSearch }: LunaNavbarProps) {
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [session, setSession] = useState<StudentSession>(() => getStudentSession());
  const headerRef = useRef<HTMLElement>(null);
  const navShellRef = useRef<HTMLDivElement>(null);
  const menuTimer = useRef<number | null>(null);
  const idleTimer = useRef<number | null>(null);
  const interactingRef = useRef(false);

  const NAV_IDLE_MS = 4000;

  const clearIdleTimer = () => {
    if (idleTimer.current) {
      window.clearTimeout(idleTimer.current);
      idleTimer.current = null;
    }
  };

  const scheduleCollapse = () => {
    clearIdleTimer();
    idleTimer.current = window.setTimeout(() => {
      if (!interactingRef.current) {
        setCollapsed(true);
      }
    }, NAV_IDLE_MS);
  };

  const wakeNavbar = () => {
    clearIdleTimer();
    setCollapsed(false);
  };

  useEffect(() => {
    setOpenMenu(null);
    setMobileOpen(false);
    setCollapsed(false);
    interactingRef.current = false;
    scheduleCollapse();
    return () => clearIdleTimer();
  }, [location.pathname]);

  useEffect(() => {
    const onOutsideDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        interactingRef.current = false;
        if (!mobileOpen && !collapsed) {
          scheduleCollapse();
        }
      }
    };
    document.addEventListener("pointerdown", onOutsideDown);
    return () => document.removeEventListener("pointerdown", onOutsideDown);
  }, [mobileOpen, collapsed]);

  useEffect(() => {
    if (openMenu !== null || mobileOpen) {
      interactingRef.current = true;
      wakeNavbar();
      return;
    }
    if (!interactingRef.current && !collapsed) {
      scheduleCollapse();
    }
  }, [openMenu, mobileOpen, collapsed]);

  useEffect(() => {
    const onSession = (e: Event) => {
      const detail = (e as CustomEvent<StudentSession>).detail;
      if (detail) setSession(detail);
    };
    window.addEventListener("ts:session-change", onSession);
    return () => window.removeEventListener("ts:session-change", onSession);
  }, []);

  useEffect(() => {
    if (openMenu === null && !mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openMenu, mobileOpen]);

  const triggerSearch = () => {
    if (onOpenSearch) onOpenSearch();
    else window.dispatchEvent(new CustomEvent("ts:open-search"));
  };

  const handleOpenMenu = (which: Exclude<OpenMenu, null>) => {
    if (menuTimer.current) window.clearTimeout(menuTimer.current);
    setOpenMenu(which);
  };

  const handleCloseMenuDelayed = () => {
    if (menuTimer.current) window.clearTimeout(menuTimer.current);
    menuTimer.current = window.setTimeout(() => setOpenMenu(null), 160);
  };

  const studyActive =
    location.pathname.startsWith("/khoa-hoc") ||
    location.pathname.startsWith("/luyen-thi") ||
    location.pathname.startsWith("/phong-thi") ||
    location.pathname.startsWith("/kho-tai-lieu");

  return (
    <header
      ref={headerRef}
      data-nav-state={collapsed ? "compact" : "expanded"}
      className="pointer-events-none sticky top-0 z-40 flex h-[76px] w-full items-center justify-center px-3 pt-3 sm:px-6"
    >
      <div
        ref={navShellRef}
        className="cf-nav-shell"
        onPointerEnter={(e) => {
          if (e.pointerType === "mouse") {
            interactingRef.current = true;
            wakeNavbar();
          } else {
            scheduleCollapse();
          }
        }}
        onPointerMove={(e) => {
          if (e.pointerType === "mouse") {
            interactingRef.current = true;
            clearIdleTimer();
          }
        }}
        onPointerLeave={() => {
          interactingRef.current = false;
          handleCloseMenuDelayed();
          if (!mobileOpen) scheduleCollapse();
        }}
        onFocusCapture={() => {
          clearIdleTimer();
        }}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            interactingRef.current = false;
            setOpenMenu(null);
            if (!mobileOpen) scheduleCollapse();
          }
        }}
      >
        {/* Single Morphing CodeFronts Dynamic Island + visionOS Glass Shell */}
        <div
          className="cf-island"
          data-nav-state={collapsed ? "compact" : "expanded"}
        >
          {/* Compact Icon Dock View (morphs cleanly on same capsule after 4s idle) */}
          <div className="cf-island__compact" aria-hidden={!collapsed}>
            <ThreeUIDock
              embedded
              onOpenSearch={triggerSearch}
              onExpandNav={() => {
                interactingRef.current = false;
                wakeNavbar();
                scheduleCollapse();
              }}
            />
          </div>

          {/* Expanded Full Navigation Bar */}
          <div className="cf-island__expanded" aria-hidden={collapsed}>
            {/* Brand */}
            <Link
              to="/"
              aria-label="TeenSchools Trang chủ"
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-[var(--border-glass)] bg-[var(--surface-raised)] px-2.5 lg:px-3 text-[13px] lg:text-sm font-bold tracking-tight whitespace-nowrap text-[var(--fg)] transition-colors hover:border-[var(--accent)]"
            >
              <BrandMark />
              <span className="hidden md:inline">TeenSchools</span>
            </Link>

            {/* Desktop Nav — Visible down to md (768px) so browser zoom never hides nav links */}
            <nav aria-label="Điều hướng chính" className="hidden items-center gap-0.5 lg:gap-1 md:flex">
              {/* 1. Phòng học hover dropdown */}
              <button
                type="button"
                aria-expanded={openMenu === "rooms"}
                aria-haspopup="true"
                onMouseEnter={() => handleOpenMenu("rooms")}
                onClick={() => setOpenMenu((m) => (m === "rooms" ? null : "rooms"))}
                className={`inline-flex min-h-[36px] lg:min-h-[38px] shrink-0 items-center gap-1 rounded-full px-2 lg:px-3 text-[11px] lg:text-xs font-semibold whitespace-nowrap transition-colors ${
                  location.pathname.startsWith("/phong") || openMenu === "rooms"
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
                }`}
              >
                <span>Phòng học</span>
                <CaretDown
                  size={12}
                  weight="bold"
                  className={`transition-transform duration-200 ${openMenu === "rooms" ? "rotate-180" : ""}`}
                />
              </button>

              {/* 2. Học tập (Gộp Khoá học + Luyện thi + Tài liệu) */}
              <button
                type="button"
                aria-expanded={openMenu === "study"}
                aria-haspopup="true"
                onMouseEnter={() => handleOpenMenu("study")}
                onClick={() => setOpenMenu((m) => (m === "study" ? null : "study"))}
                className={`inline-flex min-h-[36px] lg:min-h-[38px] shrink-0 items-center gap-1 rounded-full px-2 lg:px-3 text-[11px] lg:text-xs font-semibold whitespace-nowrap transition-colors ${
                  studyActive || openMenu === "study"
                    ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
                }`}
              >
                <span>Học tập</span>
                <CaretDown
                  size={12}
                  weight="bold"
                  className={`transition-transform duration-200 ${openMenu === "study" ? "rotate-180" : ""}`}
                />
              </button>

              {/* 3..6 Standalone non-wrapping links */}
              {PRIMARY_LINKS.map((link) => {
                const active =
                  link.to === "/"
                    ? location.pathname === "/"
                    : location.pathname.startsWith(link.to);
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    aria-current={active ? "page" : undefined}
                    onMouseEnter={handleCloseMenuDelayed}
                    className={`inline-flex min-h-[36px] lg:min-h-[38px] shrink-0 items-center rounded-full px-2 lg:px-3 text-[11px] lg:text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                        : "text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            {/* Right Actions */}
            <div className="flex shrink-0 items-center gap-1.5 lg:gap-2">
              <button
                type="button"
                onClick={triggerSearch}
                aria-label="Tìm kiếm nhanh (Ctrl+K)"
                aria-keyshortcuts="Meta+K Control+K"
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-2.5 xl:px-3 text-xs font-medium whitespace-nowrap text-[var(--fg-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--fg)]"
              >
                <MagnifyingGlass size={16} weight="regular" />
                <span className="hidden xl:inline">Tìm nhanh</span>
                <kbd className="hidden rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--fg-dim)] xl:inline">
                  ⌘K
                </kbd>
              </button>

              <ThemeSwitch />

              <Link
                to={session.signedIn ? "/hoc-vien" : "/dang-nhap"}
                aria-label="Cổng học viên"
                className="hidden h-10 shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-glass)] bg-[var(--surface-raised)] px-2.5 lg:px-3.5 text-xs font-semibold whitespace-nowrap text-[var(--fg)] transition-colors hover:border-[var(--accent)] md:inline-flex"
              >
                <UserCircle size={17} weight={session.signedIn ? "fill" : "regular"} className="text-[var(--accent)]" />
                <span className="hidden max-w-[110px] truncate lg:inline">
                  {session.signedIn ? session.name : "Học viên"}
                </span>
              </Link>

              <button
                type="button"
                aria-label="Mở menu điều hướng"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen(true)}
                className="btn-icon-only !h-10 !w-10 !min-h-[40px] !min-w-[40px] md:hidden"
              >
                <List size={20} weight="regular" />
              </button>
            </div>
          </div>
        </div>

        {/* Floating Dropdown Panels rendered outside overflow:hidden capsule so they never clip */}
        <AnimatePresence>
          {openMenu === "study" && !collapsed && (
            <motion.div
              key="study-dropdown"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              onMouseEnter={() => handleOpenMenu("study")}
              onMouseLeave={handleCloseMenuDelayed}
              className="liquid-glass pointer-events-auto absolute top-[calc(100%+12px)] left-1/2 z-50 w-[min(780px,calc(100vw-32px))] -translate-x-1/2 rounded-3xl p-5 shadow-2xl"
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {STUDY_GROUPS.map((grp) => {
                  const GroupIcon = grp.icon;
                  return (
                    <div
                      key={grp.group}
                      className="flex flex-col justify-between rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-raised)] p-3.5"
                    >
                      <div>
                        <Link
                          to={grp.to}
                          onClick={() => setOpenMenu(null)}
                          className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider whitespace-nowrap text-[var(--accent)] hover:underline"
                        >
                          <GroupIcon size={15} weight="bold" />
                          {grp.group}
                        </Link>
                        <div className="mt-3 space-y-2">
                          {grp.items.map((item) => {
                            const ItemIcon = item.icon;
                            return (
                              <Link
                                key={item.to}
                                to={item.to}
                                onClick={() => setOpenMenu(null)}
                                className="flex items-start gap-2.5 rounded-xl p-2 transition-colors hover:bg-[var(--surface)]"
                              >
                                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-glass)] bg-[var(--accent-soft)] text-[var(--accent)]">
                                  <ItemIcon size={16} />
                                </span>
                                <span className="min-w-0">
                                  <span className="block text-xs font-bold whitespace-nowrap text-[var(--fg)]">
                                    {item.label}
                                  </span>
                                  <span className="mt-0.5 block text-[11px] leading-snug text-[var(--fg-muted)]">
                                    {item.desc}
                                  </span>
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {openMenu === "rooms" && !collapsed && (
            <motion.div
              key="rooms-dropdown"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              onMouseEnter={() => handleOpenMenu("rooms")}
              onMouseLeave={handleCloseMenuDelayed}
              className="liquid-glass pointer-events-auto absolute top-[calc(100%+12px)] left-1/2 z-50 w-[min(780px,calc(100vw-32px))] -translate-x-1/2 rounded-3xl p-4 shadow-2xl"
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:col-span-8">
                  {ROOM_CATEGORIES.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={() => setOpenMenu(null)}
                        className="flex items-start gap-3 rounded-2xl p-2.5 transition-colors hover:bg-[var(--surface-raised)]"
                      >
                        <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-glass)] bg-[var(--accent-soft)] text-[var(--accent)]">
                          <Icon size={18} weight="regular" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-bold whitespace-nowrap text-[var(--fg)]">{item.label}</span>
                          <span className="mt-0.5 block text-[11px] leading-snug text-[var(--fg-muted)]">
                            {item.desc}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>

                <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-raised)] p-4 md:col-span-4">
                  <div>
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--signal)]">
                      Cổng học viên
                    </span>
                    <h3 className="mt-1.5 text-sm font-bold text-[var(--fg)]">
                      {session.signedIn ? session.name : "Học viên TeenSchools"}
                    </h3>
                    <p className="mt-1 text-xs text-[var(--fg-muted)]">
                      {session.signedIn
                        ? `${session.grade} · ${session.className}`
                        : "Theo dõi tiến độ Python, điểm thi & lịch sử đấu trường."}
                    </p>
                  </div>
                  <div className="mt-4 flex flex-col gap-2">
                    <Link
                      to="/hoc-vien"
                      onClick={() => setOpenMenu(null)}
                      className="btn-glass btn-glass-accent !min-h-[38px] w-full text-xs"
                    >
                      Góc học tập
                    </Link>
                    {!session.signedIn && (
                      <div className="flex gap-2">
                        <Link
                          to="/dang-nhap"
                          onClick={() => setOpenMenu(null)}
                          className="btn-glass !min-h-[36px] flex-1 !px-2 text-xs"
                        >
                          Đăng nhập
                        </Link>
                        <Link
                          to="/dang-ky"
                          onClick={() => setOpenMenu(null)}
                          className="btn-glass !min-h-[36px] flex-1 !px-2 text-xs"
                        >
                          Đăng ký
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="pointer-events-auto fixed inset-0 z-50 bg-black/55 backdrop-blur-sm md:hidden"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              aria-label="Menu di động"
              className="glass-scroll pointer-events-auto fixed inset-y-0 right-0 z-50 flex w-[min(360px,92vw)] flex-col border-l border-[var(--border-glass)] bg-[var(--bg-elevated)] p-5 shadow-2xl md:hidden"
            >
              <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
                <div className="flex items-center gap-2.5 text-sm font-bold text-[var(--fg)]">
                  <BrandMark />
                  <span>TeenSchools</span>
                </div>
                <button
                  type="button"
                  aria-label="Đóng menu"
                  onClick={() => setMobileOpen(false)}
                  className="btn-icon-only !h-10 !w-10 !min-h-[40px] !min-w-[40px]"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="glass-scroll mt-4 flex-1 space-y-5 overflow-y-auto pr-1">
                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                    Học tập & Ôn luyện
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    <Link to="/khoa-hoc" onClick={() => setMobileOpen(false)} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-xs font-semibold whitespace-nowrap text-[var(--fg)]">
                      Khoá học
                    </Link>
                    <Link to="/luyen-thi" onClick={() => setMobileOpen(false)} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-xs font-semibold whitespace-nowrap text-[var(--fg)]">
                      Luyện thi
                    </Link>
                    <Link to="/kho-tai-lieu" onClick={() => setMobileOpen(false)} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-xs font-semibold whitespace-nowrap text-[var(--fg)]">
                      Kho tài liệu
                    </Link>
                    {PRIMARY_LINKS.map((link) => (
                      <Link
                        key={link.to}
                        to={link.to}
                        onClick={() => setMobileOpen(false)}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-xs font-semibold whitespace-nowrap text-[var(--fg)] hover:border-[var(--accent)]"
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--fg-dim)]">
                    8 Phòng Học & Thực Hành
                  </p>
                  <div className="mt-2 space-y-1.5">
                    {ROOM_CATEGORIES.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setMobileOpen(false)}
                          className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 hover:border-[var(--accent)]"
                        >
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                            <Icon size={16} />
                          </span>
                          <span className="text-xs font-semibold whitespace-nowrap text-[var(--fg)]">{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex gap-2 border-t border-[var(--border)] pt-4">
                <Link
                  to="/hoc-vien"
                  onClick={() => setMobileOpen(false)}
                  className="btn-glass btn-glass-accent flex-1 text-xs"
                >
                  Cổng học viên
                </Link>
                <Link
                  to="/dang-nhap"
                  onClick={() => setMobileOpen(false)}
                  className="btn-glass flex-1 text-xs"
                >
                  Đăng nhập
                </Link>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}

export default LunaNavbar;
