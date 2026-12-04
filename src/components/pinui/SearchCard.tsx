import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useIsPresent } from "motion/react";

import simsData from "../../data/sims.json";
import coursesData from "../../data/courses.json";
import pythonCourseData from "../../data/python-course.json";
import articlesData from "../../data/articles.json";
import docsData from "../../data/docs.json";
import examsData from "../../data/exams.json";
import schoolsData from "../../data/edufit-schools.json";
import "./search-card.css";

/**
 * Ported from PinUI `registry/search-card/SearchCard.tsx` (MIT):
 * Morphing search card with gliding pointer sheet (`.psearch__sheet`),
 * drawn glossy miniature tiles (`.psearch__tile-art`), rolling CountBadge,
 * gradient category chips, and global ⌘K / Ctrl+K modal searching the entire
 * TeenSchools ecosystem (28 sims, 6 courses, 17 Python lessons, 36 articles,
 * 11 docs, 57 chapters, 61 universities).
 */
export interface SearchCardProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showInlineTrigger?: boolean;
  theme?: "light" | "dark";
  corner?: number;
  shortcut?: boolean;
}

type CategoryKey = "all" | "sim" | "course" | "python" | "article" | "doc" | "chapter" | "uni";

interface SearchEntry {
  id: string;
  cat: Exclude<CategoryKey, "all">;
  title: string;
  sub: string;
  badge: string;
  to: string;
  search: string;
}

interface ChipDef {
  id: Exclude<CategoryKey, "all">;
  label: string;
  from: string;
  to: string;
}

const ease = [0.23, 1, 0.32, 1] as const;
const easeInOut = [0.65, 0, 0.35, 1] as const;
const morph = { duration: 0.56, ease: [0.45, 0, 0.15, 1] as const };
const smooth = { duration: 0.32, ease: easeInOut };
const glide = { duration: 0.24, ease };
const fade = { duration: 0.18, ease };

const CATEGORY_CHIPS: ChipDef[] = [
  { id: "sim", label: "Mô phỏng", from: "#7cc0ff", to: "#b5dcff" },
  { id: "python", label: "Python 10", from: "#9ee98f", to: "#ccf5c3" },
  { id: "course", label: "Khoá học", from: "#f7c76a", to: "#fbe0a4" },
  { id: "article", label: "Đời sống", from: "#f6cffc", to: "#e7b9f9" },
  { id: "doc", label: "Tài liệu", from: "#ffd28a", to: "#ffe5bd" },
  { id: "chapter", label: "Chương thi", from: "#a5b4fc", to: "#d2d9fe" },
  { id: "uni", label: "Đại học", from: "#99f6e4", to: "#ccfbf1" },
];

const Icon = ({ size, stroke = 2, children }: { size: number; stroke?: number; children: ReactNode }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={stroke}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const SearchIcon = (p: { size: number; stroke?: number }) => (
  <Icon {...p}>
    <path d="m21 21-4.34-4.34" />
    <circle cx="11" cy="11" r="8" />
  </Icon>
);

const XIcon = (p: { size: number; stroke?: number }) => (
  <Icon {...p}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </Icon>
);

const TrashIcon = (p: { size: number; stroke?: number }) => (
  <Icon {...p}>
    <path d="M10 11v6" />
    <path d="M14 11v6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    <path d="M3 6h18" />
    <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
  </Icon>
);

const RestoreIcon = (p: { size: number; stroke?: number }) => (
  <Icon {...p}>
    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
    <path d="M3 3v5h5" />
  </Icon>
);

type Box = [number, number, number, number, number | string, string];
const at = ([left, top, width, height, radius, background]: Box) => ({
  left,
  top,
  width,
  height,
  borderRadius: radius,
  background,
});

function Tile({ face, glow, children }: { face: string; glow: string; children: ReactNode }) {
  return (
    <div className="psearch__tile">
      <div
        className="psearch__tile-art"
        style={{ background: face, boxShadow: `inset 0 1px 1px rgba(255,255,255,.65), 0 6px 14px -6px ${glow}` }}
      >
        {children}
      </div>
    </div>
  );
}

function CategoryTile({ cat }: { cat: Exclude<CategoryKey, "all"> }) {
  if (cat === "sim" || cat === "course") {
    return (
      <Tile face="linear-gradient(150deg,#7cc0ff 0%,#3d8af5 55%,#2266e3 100%)" glow="rgba(34,102,227,.55)">
        <span className="psearch__window" style={at([12, 12, 64, 64, "10px 0 0 0", "#cfe7ff"])}>
          <span className="psearch__window-bar">
            <i />
            <i />
            <i />
          </span>
          <span className="psearch__window-line" style={{ marginTop: 12 }} />
          <span className="psearch__window-line" style={{ marginTop: 14 }} />
        </span>
      </Tile>
    );
  }
  if (cat === "python") {
    return (
      <Tile face="linear-gradient(150deg,#9ee98f 0%,#5cd062 55%,#38b54a 100%)" glow="rgba(56,181,74,.55)">
        <span className="psearch__switch psearch__switch--on" style={at([16, 16, 46, 22, 999, "rgba(255,255,255,.8)"])}>
          <i />
        </span>
        <span className="psearch__switch psearch__switch--off" style={at([16, 42, 46, 22, 999, "rgba(255,255,255,.55)"])}>
          <i />
        </span>
      </Tile>
    );
  }
  if (cat === "article" || cat === "chapter") {
    return (
      <Tile face="linear-gradient(140deg,#f6cffc 0%,#d79bf3 50%,#a75be6 100%)" glow="rgba(167,91,230,.55)">
        <span style={at([0, 13, 62, 63, "0 12px 0 0", "rgba(255,255,255,.45)"])} />
        <span style={at([32, 22, 24, 9, 999, "#a24de0"])} />
        <span style={at([5, 38, 24, 32, 5, "rgba(255,255,255,.6)"])} />
        <span style={at([33, 38, 22, 32, 5, "rgba(255,255,255,.45)"])} />
      </Tile>
    );
  }
  return (
    <Tile face="linear-gradient(150deg,#ffd28a 0%,#ffa25c 55%,#f47b36 100%)" glow="rgba(244,123,54,.55)">
      <span style={at([14, 18, 48, 34, 10, "rgba(255,255,255,.75)"])} />
      <span style={{ ...at([22, 48, 10, 10, 0, "rgba(255,255,255,.75)"]), rotate: "45deg" }} />
      <span style={at([22, 27, 30, 4, 999, "#f6914a"])} />
      <span style={at([22, 36, 20, 4, 999, "#f9b27c"])} />
    </Tile>
  );
}

function stripDiacritics(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function buildCatalog(): SearchEntry[] {
  const entries: SearchEntry[] = [];

  for (const s of simsData.sims) {
    const raw = `${s.title} ${s.subtitle} ${s.domain} ${s.badge} ${s.grade}`;
    entries.push({
      id: `sim-${s.id}`,
      cat: "sim",
      title: s.title,
      sub: s.subtitle,
      badge: `Lớp ${s.grade}`,
      to: `/phong-mo-phong?sim=${encodeURIComponent(s.id)}`,
      search: `${raw.toLowerCase()} ${stripDiacritics(raw)}`,
    });
  }

  for (const c of coursesData.courses) {
    const raw = `${c.title} ${c.level} ${c.summary} ${c.tag}`;
    entries.push({
      id: `course-${c.id}`,
      cat: "course",
      title: c.title,
      sub: c.summary,
      badge: c.hours,
      to: c.route,
      search: `${raw.toLowerCase()} ${stripDiacritics(raw)}`,
    });
  }

  const pyLessons = Object.values(pythonCourseData.lessons) as {
    id: number;
    number: string;
    title: string;
    subtitle: string;
    category: string;
  }[];
  for (const l of pyLessons) {
    const raw = `python bài ${l.number} ${l.title} ${l.subtitle} ${l.category}`;
    entries.push({
      id: `py-${l.id}`,
      cat: "python",
      title: `Bài ${l.number}: ${l.title}`,
      sub: l.subtitle,
      badge: l.category,
      to: `/khoa-hoc/python?lesson=${l.id}`,
      search: `${raw.toLowerCase()} ${stripDiacritics(raw)}`,
    });
  }

  for (const a of articlesData as { id: number | string; title: string; category: string; desc: string }[]) {
    const raw = `${a.title} ${a.category} ${a.desc}`;
    entries.push({
      id: `art-${a.id}`,
      cat: "article",
      title: a.title,
      sub: a.desc,
      badge: a.category,
      to: `/vat-ly-doi-song?article=${a.id}`,
      search: `${raw.toLowerCase()} ${stripDiacritics(raw)}`,
    });
  }

  for (const d of docsData as { id: number; title: string; topic: string; grade: string; format: string }[]) {
    const raw = `${d.title} ${d.topic} ${d.grade} ${d.format}`;
    entries.push({
      id: `doc-${d.id}`,
      cat: "doc",
      title: d.title,
      sub: `${d.topic} · ${d.grade}`,
      badge: d.format,
      to: `/kho-tai-lieu?doc=${d.id}`,
      search: `${raw.toLowerCase()} ${stripDiacritics(raw)}`,
    });
  }

  for (const ch of examsData.chapters) {
    const raw = `${ch.name} ${ch.subject} lớp ${ch.grade}`;
    entries.push({
      id: `ch-${ch.id}`,
      cat: "chapter",
      title: ch.name,
      sub: `${ch.subject} · Lớp ${ch.grade}`,
      badge: `Lớp ${ch.grade}`,
      to: `/luyen-thi`,
      search: `${raw.toLowerCase()} ${stripDiacritics(raw)}`,
    });
  }

  for (const u of schoolsData as { code: string; name: string; short_name: string; region: string; badge: string }[]) {
    const raw = `${u.code} ${u.name} ${u.short_name} ${u.region} ${u.badge}`;
    entries.push({
      id: `uni-${u.code}`,
      cat: "uni",
      title: u.name,
      sub: `${u.code} · ${u.region} · ${u.badge}`,
      badge: u.code,
      to: `/edufit?uni=${encodeURIComponent(u.code)}`,
      search: `${raw.toLowerCase()} ${stripDiacritics(raw)}`,
    });
  }

  return entries;
}

function ResultRow({
  item,
  index,
  active,
  hideDivider,
  onTrack,
  onSelect,
  onDismiss,
}: {
  item: SearchEntry;
  index: number;
  active: boolean;
  hideDivider: boolean;
  onTrack: (id: string, el: HTMLElement) => void;
  onSelect: (to: string) => void;
  onDismiss: (id: string) => void;
}) {
  const [tip, setTip] = useState(false);
  const isPresent = useIsPresent();

  useEffect(() => {
    if (!active) setTip(false);
  }, [active]);

  const track = (e: { currentTarget: HTMLElement }) => onTrack(item.id, e.currentTarget);

  return (
    <motion.li
      initial={{ height: 0 }}
      animate={{ height: "auto", transition: smooth }}
      exit={{ height: 0, opacity: 0, transition: { height: smooth, opacity: { duration: 0.16, ease } } }}
      onPointerEnter={track}
      onFocus={track}
      className={`psearch__row${isPresent ? "" : " psearch__row--leaving"}`}
      style={{ zIndex: active ? 3 : 2 }}
    >
      <div className="psearch__divider" style={{ opacity: hideDivider ? 0 : 1 }} />

      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0, transition: { duration: 0.28, ease, delay: Math.min(index, 6) * 0.03 } }}
        className="psearch__row-body"
        role="option"
        aria-selected={active}
        onClick={() => onSelect(item.to)}
      >
        <motion.div animate={{ scale: active ? 1.05 : 1, y: active ? -1 : 0 }} transition={glide}>
          <CategoryTile cat={item.cat} />
        </motion.div>

        <div className="psearch__row-text">
          <div className="psearch__row-title">{item.title}</div>
          <div className="psearch__row-sub">{item.sub}</div>
        </div>

        <span className="psearch__badge">{item.badge}</span>

        <div className="psearch__remove-slot">
          <motion.button
            type="button"
            aria-label={`Ẩn ${item.title}`}
            initial={false}
            animate={{ opacity: active ? 1 : 0, x: active ? 0 : 6 }}
            transition={{ duration: 0.2, ease }}
            whileTap={{ scale: 0.88 }}
            onPointerEnter={() => setTip(true)}
            onPointerLeave={() => setTip(false)}
            onFocus={() => setTip(true)}
            onBlur={() => setTip(false)}
            onClick={(e) => {
              e.stopPropagation();
              onDismiss(item.id);
            }}
            className={`psearch__remove${active ? "" : " psearch__remove--idle"}`}
          >
            <TrashIcon size={15} />
          </motion.button>

          <AnimatePresence>
            {tip && (
              <motion.div
                role="tooltip"
                initial={{ opacity: 0, x: 4, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1, transition: { duration: 0.16, ease, delay: 0.18 } }}
                exit={{ opacity: 0, x: 2, scale: 0.98, transition: { duration: 0.1, ease } }}
                style={{ originX: 1 }}
                className="psearch__tip"
              >
                Ẩn gợi ý
                <span className="psearch__tip-arrow" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.li>
  );
}

type Hover = { id: string; top: number; height: number; shown: boolean; jump: boolean };

function CountBadge({ value }: { value: number }) {
  return (
    <span className="psearch__count">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -12, opacity: 0 }}
          transition={smooth}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function getSiteTheme(): "light" | "dark" {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

export function SearchCard({
  open: controlledOpen,
  onOpenChange,
  showInlineTrigger = false,
  theme,
  corner = 24,
  shortcut = true,
}: SearchCardProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;

  const [siteTheme, setSiteTheme] = useState<"light" | "dark">(() => theme ?? getSiteTheme());
  const activeTheme = theme ?? siteTheme;

  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<CategoryKey>("all");
  const [visibleChips, setVisibleChips] = useState<ChipDef[]>(CATEGORY_CHIPS);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => new Set());
  const [hover, setHover] = useState<Hover | null>(null);
  const [mac, setMac] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const setOpen = useCallback(
    (next: boolean) => {
      setInternalOpen(next);
      onOpenChange?.(next);
      if (!next) {
        setQuery("");
        setHover(null);
      }
    },
    [onOpenChange],
  );

  const catalog = useMemo(() => buildCatalog(), []);

  useEffect(() => {
    setMac(/Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent));
  }, []);

  useEffect(() => {
    if (theme) return;
    const sync = () => setSiteTheme(getSiteTheme());
    window.addEventListener("ts:theme-change", sync);
    const mo = new MutationObserver(sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => {
      window.removeEventListener("ts:theme-change", sync);
      mo.disconnect();
    };
  }, [theme]);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search, setOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (shortcut && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        setOpen(false);
      }
    };
    const onExternalOpen = () => setOpen(true);

    window.addEventListener("keydown", onKey);
    window.addEventListener("ts:open-search", onExternalOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("ts:open-search", onExternalOpen);
    };
  }, [open, shortcut, setOpen]);

  useEffect(() => {
    if (open) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 40);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qPlain = stripDiacritics(q);
    const allowedCats = new Set(visibleChips.map((c) => c.id));
    const pool = catalog.filter(
      (item) =>
        !dismissedIds.has(item.id) &&
        (cat === "all" ? allowedCats.has(item.cat) : item.cat === cat),
    );
    if (!q) return pool.slice(0, 12);
    return pool.filter((item) => item.search.includes(q) || item.search.includes(qPlain)).slice(0, 24);
  }, [catalog, cat, dismissedIds, query, visibleChips]);

  const radius = Math.max(0, Math.min(40, corner));
  const inner = Math.max(0, radius - 6);

  const onTrack = (id: string, el: HTMLElement) => {
    const top = el.offsetTop;
    const height = el.offsetHeight;
    setHover((h) =>
      h && h.shown && h.id === id && h.top === top && h.height === height
        ? h
        : { id, top, height, shown: true, jump: !h || !h.shown },
    );
  };
  const hideSheet = () => setHover((h) => (h && h.shown ? { ...h, shown: false, jump: false } : h));

  const shownId = hover?.shown && filtered.some((i) => i.id === hover.id) ? hover.id : null;
  const activeIndex = filtered.findIndex((i) => i.id === shownId);
  const still = { duration: 0 };

  const handleSelect = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  const resetFilters = () => {
    setCat("all");
    setVisibleChips(CATEGORY_CHIPS);
    setDismissedIds(new Set());
    setQuery("");
  };

  return (
    <>
      {showInlineTrigger && (
        <div className="psearch" data-theme={activeTheme}>
          <motion.div
            layout
            transition={morph}
            onClick={() => setOpen(true)}
            className="psearch__card"
            style={{ borderRadius: radius }}
          >
            <div className="psearch__bar">
              <span className="psearch__glass">
                <SearchIcon size={17} stroke={2.2} />
              </span>
              <span className="psearch__input flex items-center text-[var(--psearch-placeholder)]">
                Tìm mô phỏng, Python, trường ĐH...
              </span>
              <kbd className="psearch__kbd">{mac ? "⌘K" : "Ctrl K"}</kbd>
            </div>
          </motion.div>
        </div>
      )}

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[70] flex items-start justify-center px-3 pt-[8vh] sm:px-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />

            <div className="psearch psearch--open relative z-10" data-theme={activeTheme}>
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label="Tìm kiếm toàn hệ sinh thái TeenSchools"
                initial={{ opacity: 0, y: -12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.97 }}
                transition={morph}
                className="psearch__card psearch__card--open"
                style={{ borderRadius: radius }}
              >
                {/* Search bar */}
                <div className="psearch__bar">
                  <span className="psearch__glass">
                    <SearchIcon size={18} stroke={2.2} />
                  </span>
                  <input
                    ref={inputRef}
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        e.preventDefault();
                        setOpen(false);
                      } else if (e.key === "Enter" && filtered.length > 0) {
                        const target = filtered[activeIndex >= 0 ? activeIndex : 0];
                        if (target) handleSelect(target.to);
                      }
                    }}
                    placeholder={`Tìm trong ${catalog.length} học liệu (mô phỏng, Python, 61 trường ĐH...)`}
                    aria-label="Từ khóa tìm kiếm"
                    className="psearch__input"
                  />

                  <motion.button
                    type="button"
                    aria-label={query ? "Xoá từ khóa" : "Đóng tìm kiếm"}
                    initial={{ opacity: 0, scale: 0.7, rotate: -45 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    transition={{ duration: 0.28, ease }}
                    whileTap={{ scale: 0.88 }}
                    onClick={() => {
                      if (query) {
                        setQuery("");
                        inputRef.current?.focus();
                      } else {
                        setOpen(false);
                      }
                    }}
                    className="psearch__close"
                  >
                    <XIcon size={15} stroke={2.2} />
                  </motion.button>
                </div>

                {/* Unfolding panel */}
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.36, ease, delay: 0.08 } }}
                  className="psearch__body"
                >
                  <div className="psearch__panel" style={{ borderRadius: inner }}>
                    <div className="psearch__head">
                      <span className="psearch__head-label">
                        {query.trim()
                          ? `Tìm thấy ${filtered.length} kết quả`
                          : "Khám phá nhanh học liệu"}
                      </span>
                      {(dismissedIds.size > 0 || cat !== "all" || visibleChips.length < CATEGORY_CHIPS.length) && (
                        <button type="button" onClick={resetFilters} className="psearch__action">
                          <RestoreIcon size={12} stroke={2.4} />
                          <span>Khôi phục</span>
                        </button>
                      )}
                    </div>

                    <ul role="listbox" className="psearch__list glass-scroll" onPointerLeave={hideSheet}>
                      <motion.div
                        aria-hidden="true"
                        className="psearch__sheet"
                        initial={false}
                        animate={{ y: hover?.top ?? 0, height: hover?.height ?? 0, opacity: shownId ? 1 : 0 }}
                        transition={{
                          y: hover?.jump ? still : glide,
                          height: hover?.jump ? still : glide,
                          opacity: fade,
                        }}
                      />

                      <AnimatePresence initial={false}>
                        {filtered.map((item, i) => (
                          <ResultRow
                            key={item.id}
                            item={item}
                            index={i}
                            active={item.id === shownId}
                            hideDivider={activeIndex !== -1 && (i === activeIndex || i === activeIndex + 1)}
                            onTrack={onTrack}
                            onSelect={handleSelect}
                            onDismiss={(id) => {
                              hideSheet();
                              setDismissedIds((prev) => new Set(prev).add(id));
                            }}
                          />
                        ))}
                      </AnimatePresence>

                      <AnimatePresence initial={false}>
                        {filtered.length === 0 && (
                          <motion.li
                            key="empty"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={smooth}
                            className="psearch__empty"
                          >
                            <div>
                              {query.trim()
                                ? `Không tìm thấy kết quả phù hợp với “${query.trim()}”.`
                                : "Không còn mục nào hiển thị."}
                            </div>
                          </motion.li>
                        )}
                      </AnimatePresence>
                    </ul>
                    <div className="psearch__foot" />
                  </div>

                  {/* Gradient Category Chips */}
                  <div className="psearch__chips">
                    <motion.button
                      layout
                      type="button"
                      transition={smooth}
                      whileTap={{ scale: 0.96 }}
                      onClick={resetFilters}
                      data-active={cat === "all"}
                      aria-label={`Tất cả danh mục, ${visibleChips.length} nhóm. Bấm để đặt lại`}
                      className="psearch__chip psearch__chip--lead"
                    >
                      <CountBadge value={visibleChips.length} />
                      <span>Tất cả</span>
                    </motion.button>

                    <AnimatePresence mode="popLayout" initial={false}>
                      {visibleChips.map((chip) => {
                        const active = cat === chip.id;
                        return (
                          <motion.div
                            key={chip.id}
                            layout
                            initial={{ opacity: 0, scale: 0.85 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.85 }}
                            transition={smooth}
                            data-active={active}
                            onClick={() => setCat(active ? "all" : chip.id)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                setCat(active ? "all" : chip.id);
                              }
                            }}
                            className="psearch__chip cursor-pointer"
                            style={{ background: `linear-gradient(90deg,${chip.from} 0%,${chip.to} 100%)` }}
                          >
                            <motion.button
                              type="button"
                              aria-label={`Ẩn nhóm ${chip.label}`}
                              whileTap={{ scale: 0.86 }}
                              transition={smooth}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (cat === chip.id) setCat("all");
                                setVisibleChips((list) => list.filter((c) => c.id !== chip.id));
                              }}
                              className="psearch__chip-x"
                            >
                              <XIcon size={12} stroke={2.4} />
                            </motion.button>
                            <span>{chip.label}</span>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                </motion.div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

export default SearchCard;
