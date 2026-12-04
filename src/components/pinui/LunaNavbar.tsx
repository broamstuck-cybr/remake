import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Atom,
  BookOpen,
  CaretDown,
  Code,
  Compass,
  Exam,
  GameController,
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
 * Ported & adapted from PinUI `luna-hero/LunaNavbar.tsx` (MIT):
 * Floating liquid-glass navbar + desktop mega-popover + mobile drawer
 * + ⌘K search trigger + ThemeSwitch + Student Portal badge.
 */
export interface LunaNavbarProps {
  onOpenSearch?: () => void;
}

const PRIMARY_LINKS = [
  { label: "Trang chủ", to: "/" },
  { label: "Khoá học", to: "/khoa-hoc" },
  { label: "Luyện thi", to: "/luyen-thi" },
  { label: "Đời sống", to: "/vat-ly-doi-song" },
  { label: "EduFit", to: "/edufit" },
  { label: "Tài liệu", to: "/kho-tai-lieu" },
  { label: "Tác giả", to: "/tac-gia" },
] as const;

const ROOM_CATEGORIES = [
  {
    label: "Python Lớp 10",
    desc: "17 bài học GDPT 2018 & thực hành trực tiếp",
    to: "/khoa-hoc/python",
    icon: BookOpen,
  },
  {
    label: "Phòng Mô Phỏng",
    desc: "28 thí nghiệm Vật lí 3D/Canvas tương tác",
    to: "/phong-mo-phong",
    icon: Atom,
  },
  {
    label: "Phòng Lab Code",
    desc: "Lập trình Python & Scratch trực tuyến",
    to: "/phong-lab",
    icon: Code,
  },
  {
    label: "Phòng Thi Trắc Nghiệm",
    desc: "197 câu hỏi Toán & Vật lí có giải thích",
    to: "/phong-thi",
    icon: Exam,
  },
  {
    label: "Đấu Trường Vật Lí",
    desc: "100 câu hỏi + 3 quyền trợ giúp truyền hình",
    to: "/dau-truong-vat-ly",
    icon: Trophy,
  },
  {
    label: "Nữ Hoàng Toán Học",
    desc: "135 thử thách Toán THPT cùng cố vấn Hypatia",
    to: "/nu-hoang-toan-hoc",
    icon: GameController,
  },
  {
    label: "Vua Bàn Phím",
    desc: "16 đoạn luyện gõ & code Python chuẩn 10 ngón",
    to: "/vua-ban-phim",
    icon: Keyboard,
  },
  {
    label: "Tất cả 8 Phòng Học",
    desc: "Không gian tổng hợp toàn bộ hệ sinh thái",
    to: "/phong-hoc",
    icon: Compass,
  },
] as const;

function BrandMark() {
  return (
    <svg viewBox="0 0 36 36" width="22" height="22" aria-hidden="true" className="shrink-0">
      <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeWidth="2.2" />
      <ellipse cx="18" cy="18" rx="14" ry="5.5" transform="rotate(-24 18 18)" fill="none" stroke="var(--accent)" strokeWidth="2" />
      <circle cx="18" cy="18" r="3.4" fill="var(--accent)" />
    </svg>
  );
}

export function LunaNavbar({ onOpenSearch }: LunaNavbarProps) {
  const location = useLocation();
  const reduceMotion = useReducedMotion();
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [session, setSession] = useState<StudentSession>(() => getStudentSession());
  const headerRef = useRef<HTMLElement>(null);
  const megaRef = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<number | null>(null);
  const idleTimer = useRef<number | null>(null);
  const interactingRef = useRef(false);

  const NAV_IDLE_MS = 4000;
  const NAV_SPRING = reduceMotion
    ? { duration: 0.01 }
    : { type: "spring" as const, stiffness: 320, damping: 28 };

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
    setMegaOpen(false);
    setMobileOpen(false);
    setCollapsed(false);
    interactingRef.current = false;
    scheduleCollapse();
    return () => clearIdleTimer();
  }, [location.pathname]);

  useEffect(() => {
    const onOutsideDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        interactingRef.current = false;
        if (!megaOpen && !mobileOpen && !collapsed) {
          scheduleCollapse();
        }
      }
    };
    document.addEventListener("pointerdown", onOutsideDown);
    return () => document.removeEventListener("pointerdown", onOutsideDown);
  }, [megaOpen, mobileOpen, collapsed]);

  useEffect(() => {
    if (megaOpen || mobileOpen) {
      interactingRef.current = true;
      wakeNavbar();
      return;
    }
    if (!interactingRef.current && !collapsed) {
      scheduleCollapse();
    }
  }, [megaOpen, mobileOpen, collapsed]);

  useEffect(() => {
    const onSession = (e: Event) => {
      const detail = (e as CustomEvent<StudentSession>).detail;
      if (detail) setSession(detail);
    };
    window.addEventListener("ts:session-change", onSession);
    return () => window.removeEventListener("ts:session-change", onSession);
  }, []);

  useEffect(() => {
    if (!megaOpen && !mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMegaOpen(false);
        setMobileOpen(false);
      }
    };
    const onDown = (e: PointerEvent) => {
      if (megaOpen && megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [megaOpen, mobileOpen]);

  const triggerSearch = () => {
    if (onOpenSearch) onOpenSearch();
    else window.dispatchEvent(new CustomEvent("ts:open-search"));
  };

  const openMega = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    setMegaOpen(true);
  };

  const closeMegaDelayed = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setMegaOpen(false), 160);
  };

  return (
    <header
      ref={headerRef}
      data-nav-state={collapsed ? "compact" : "expanded"}
      className="pointer-events-none sticky top-0 z-40 flex h-[76px] w-full items-center justify-center px-3 pt-3 sm:px-6"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {collapsed ? (
          <motion.div
            key="nav-compact-dock"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -6 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: -6 }}
            transition={NAV_SPRING}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") {
                interactingRef.current = true;
                wakeNavbar();
              }
            }}
            onFocusCapture={() => {
              interactingRef.current = false;
              wakeNavbar();
              scheduleCollapse();
            }}
            className="pointer-events-auto flex max-w-full justify-center"
          >
            <ThreeUIDock
              embedded
              onOpenSearch={triggerSearch}
              onExpandNav={() => {
                interactingRef.current = false;
                wakeNavbar();
                scheduleCollapse();
              }}
            />
          </motion.div>
        ) : (
          <motion.div
            key="nav-expanded-bar"
            initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -4 }}
            animate={reduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -4 }}
            transition={NAV_SPRING}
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
              if (!megaOpen && !mobileOpen) scheduleCollapse();
            }}
            onFocusCapture={() => {
              clearIdleTimer();
            }}
            onBlurCapture={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                interactingRef.current = false;
                if (!megaOpen && !mobileOpen) scheduleCollapse();
              }
            }}
            className="liquid-glass pointer-events-auto mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 rounded-full px-3 sm:px-5"
          >
        {/* Brand */}
        <Link
          to="/"
          aria-label="TeenSchools Trang chủ"
          className="inline-flex h-10 shrink-0 items-center gap-2.5 rounded-full border border-[var(--border-glass)] bg-[var(--surface-raised)] px-3.5 text-sm font-bold tracking-tight text-[var(--fg)] transition-colors hover:border-[var(--accent)]"
        >
          <BrandMark />
          <span className="hidden sm:inline">TeenSchools</span>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Điều hướng chính" className="hidden items-center gap-0.5 lg:flex">
          <div
            ref={megaRef}
            className="relative"
            onMouseEnter={openMega}
            onMouseLeave={closeMegaDelayed}
          >
            <button
              type="button"
              aria-expanded={megaOpen}
              aria-haspopup="true"
              onClick={() => setMegaOpen((v) => !v)}
              className={`inline-flex min-h-[38px] items-center gap-1 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                location.pathname.startsWith("/phong") || megaOpen
                  ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
              }`}
            >
              Phòng học
              <CaretDown
                size={13}
                weight="bold"
                className={`transition-transform duration-200 ${megaOpen ? "rotate-180" : ""}`}
              />
            </button>

            <AnimatePresence>
              {megaOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="liquid-glass absolute top-[calc(100%+12px)] left-1/2 z-50 w-[min(760px,calc(100vw-32px))] -translate-x-1/2 rounded-3xl p-4 shadow-2xl"
                >
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 md:col-span-8">
                      {ROOM_CATEGORIES.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.to}
                            to={item.to}
                            onClick={() => setMegaOpen(false)}
                            className="flex items-start gap-3 rounded-2xl p-2.5 transition-colors hover:bg-[var(--surface-raised)]"
                          >
                            <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-glass)] bg-[var(--accent-soft)] text-[var(--accent)]">
                              <Icon size={18} weight="regular" />
                            </span>
                            <span className="min-w-0">
                              <span className="block text-xs font-bold text-[var(--fg)]">{item.label}</span>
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
                          onClick={() => setMegaOpen(false)}
                          className="btn-glass btn-glass-accent !min-h-[38px] w-full text-xs"
                        >
                          Vào góc học tập
                        </Link>
                        {!session.signedIn && (
                          <div className="flex gap-2">
                            <Link
                              to="/dang-nhap"
                              onClick={() => setMegaOpen(false)}
                              className="btn-glass !min-h-[36px] flex-1 !px-2 text-xs"
                            >
                              Đăng nhập
                            </Link>
                            <Link
                              to="/dang-ky"
                              onClick={() => setMegaOpen(false)}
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
                className={`inline-flex min-h-[38px] items-center rounded-full px-3 text-xs font-semibold whitespace-nowrap transition-colors ${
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

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={triggerSearch}
            aria-label="Tìm kiếm nhanh (Ctrl+K)"
            aria-keyshortcuts="Meta+K Control+K"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--fg-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--fg)]"
          >
            <MagnifyingGlass size={16} weight="regular" />
            <span className="hidden sm:inline">Tìm nhanh</span>
            <kbd className="hidden rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--fg-dim)] md:inline">
              ⌘K
            </kbd>
          </button>

          <ThemeSwitch />

          <Link
            to={session.signedIn ? "/hoc-vien" : "/dang-nhap"}
            aria-label="Cổng học viên"
            className="hidden h-10 items-center gap-2 rounded-full border border-[var(--border-glass)] bg-[var(--surface-raised)] px-3.5 text-xs font-semibold text-[var(--fg)] transition-colors hover:border-[var(--accent)] sm:inline-flex"
          >
            <UserCircle size={17} weight={session.signedIn ? "fill" : "regular"} className="text-[var(--accent)]" />
            <span className="max-w-[110px] truncate">
              {session.signedIn ? session.name : "Học viên"}
            </span>
          </Link>

          <button
            type="button"
            aria-label="Mở menu điều hướng"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(true)}
            className="btn-icon-only !h-10 !w-10 !min-h-[40px] !min-w-[40px] lg:hidden"
          >
            <List size={20} weight="regular" />
          </button>
        </div>
      </motion.div>
      )}
      </AnimatePresence>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              aria-label="Menu di động"
              className="glass-scroll fixed inset-y-0 right-0 z-50 flex w-[min(360px,92vw)] flex-col border-l border-[var(--border-glass)] bg-[var(--bg-elevated)] p-5 shadow-2xl lg:hidden"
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
                  <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--fg-dim)]">
                    Trang chính
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {PRIMARY_LINKS.map((link) => (
                      <Link
                        key={link.to}
                        to={link.to}
                        onClick={() => setMobileOpen(false)}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)]"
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
                          <span className="text-xs font-semibold text-[var(--fg)]">{item.label}</span>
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
