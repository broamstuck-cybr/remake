import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Atom,
  BookOpen,
  Compass,
  Exam,
  FileText,
  GraduationCap,
  MagnifyingGlass,
  Sparkle,
  X,
} from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";

import simsData from "../../data/sims.json";
import coursesData from "../../data/courses.json";
import pythonCourseData from "../../data/python-course.json";
import articlesData from "../../data/articles.json";
import docsData from "../../data/docs.json";
import examsData from "../../data/exams.json";
import schoolsData from "../../data/edufit-schools.json";

/**
 * Ported & adapted from PinUI `registry/search-card/SearchCard.tsx` (MIT):
 * Global ⌘K / Ctrl+K morphing command search across all TeenSchools datasets:
 * 28 sims, 6 courses, 17 Python lessons, 36 life-physics articles, 11 docs,
 * 57 curriculum chapters, and 61 universities.
 */
export interface SearchCardProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showInlineTrigger?: boolean;
}

type CategoryKey =
  | "all"
  | "sim"
  | "course"
  | "python"
  | "article"
  | "doc"
  | "chapter"
  | "uni";

interface SearchEntry {
  id: string;
  cat: Exclude<CategoryKey, "all">;
  title: string;
  sub: string;
  badge: string;
  to: string;
  search: string;
}

const CATEGORIES: { id: CategoryKey; label: string }[] = [
  { id: "all", label: "Tất cả" },
  { id: "sim", label: "Mô phỏng" },
  { id: "python", label: "Python 10" },
  { id: "course", label: "Khoá học" },
  { id: "article", label: "Đời sống" },
  { id: "doc", label: "Tài liệu" },
  { id: "chapter", label: "Chương thi" },
  { id: "uni", label: "Đại học" },
];

const CAT_ICON: Record<Exclude<CategoryKey, "all">, typeof Atom> = {
  sim: Atom,
  course: Compass,
  python: BookOpen,
  article: Sparkle,
  doc: FileText,
  chapter: Exam,
  uni: GraduationCap,
};

function buildCatalog(): SearchEntry[] {
  const entries: SearchEntry[] = [];

  for (const s of simsData.sims) {
    entries.push({
      id: `sim-${s.id}`,
      cat: "sim",
      title: s.title,
      sub: s.subtitle,
      badge: `Lớp ${s.grade}`,
      to: `/phong-mo-phong?sim=${encodeURIComponent(s.id)}`,
      search: `${s.title} ${s.subtitle} ${s.domain} ${s.badge} ${s.grade}`.toLowerCase(),
    });
  }

  for (const c of coursesData.courses) {
    entries.push({
      id: `course-${c.id}`,
      cat: "course",
      title: c.title,
      sub: c.summary,
      badge: c.hours,
      to: c.route,
      search: `${c.title} ${c.level} ${c.summary} ${c.tag}`.toLowerCase(),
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
    entries.push({
      id: `py-${l.id}`,
      cat: "python",
      title: `Bài ${l.number}: ${l.title}`,
      sub: l.subtitle,
      badge: l.category,
      to: `/khoa-hoc/python?lesson=${l.id}`,
      search: `python bài ${l.number} ${l.title} ${l.subtitle} ${l.category}`.toLowerCase(),
    });
  }

  for (const a of articlesData as { id: number | string; title: string; category: string; desc: string }[]) {
    entries.push({
      id: `art-${a.id}`,
      cat: "article",
      title: a.title,
      sub: a.desc,
      badge: a.category,
      to: `/vat-ly-doi-song?article=${a.id}`,
      search: `${a.title} ${a.category} ${a.desc}`.toLowerCase(),
    });
  }

  for (const d of docsData as { id: number; title: string; topic: string; grade: string; format: string }[]) {
    entries.push({
      id: `doc-${d.id}`,
      cat: "doc",
      title: d.title,
      sub: `${d.topic} · ${d.grade}`,
      badge: d.format,
      to: `/kho-tai-lieu?doc=${d.id}`,
      search: `${d.title} ${d.topic} ${d.grade} ${d.format}`.toLowerCase(),
    });
  }

  for (const ch of examsData.chapters) {
    entries.push({
      id: `ch-${ch.id}`,
      cat: "chapter",
      title: ch.name,
      sub: `${ch.subject} · Lớp ${ch.grade}`,
      badge: `Lớp ${ch.grade}`,
      to: `/luyen-thi`,
      search: `${ch.name} ${ch.subject} lớp ${ch.grade}`.toLowerCase(),
    });
  }

  for (const u of schoolsData as { code: string; name: string; short_name: string; region: string; badge: string }[]) {
    entries.push({
      id: `uni-${u.code}`,
      cat: "uni",
      title: u.name,
      sub: `${u.code} · ${u.region} · ${u.badge}`,
      badge: u.code,
      to: `/edufit?uni=${encodeURIComponent(u.code)}`,
      search: `${u.code} ${u.name} ${u.short_name} ${u.region} ${u.badge}`.toLowerCase(),
    });
  }

  return entries;
}

export function SearchCard({
  open: controlledOpen,
  onOpenChange,
  showInlineTrigger = false,
}: SearchCardProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean) => {
    setInternalOpen(next);
    onOpenChange?.(next);
    if (!next) setQuery("");
  };

  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<CategoryKey>("all");
  const [hoverId, setHoverId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const catalog = useMemo(() => buildCatalog(), []);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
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
  }, [open, query]);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = cat === "all" ? catalog : catalog.filter((item) => item.cat === cat);
    if (!q) return pool.slice(0, 12);
    return pool.filter((item) => item.search.includes(q)).slice(0, 24);
  }, [catalog, cat, query]);

  const handleSelect = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <>
      {showInlineTrigger && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="liquid-glass inline-flex h-12 w-full max-w-md items-center justify-between gap-3 rounded-full px-5 text-sm text-[var(--fg-muted)] transition-colors hover:border-[var(--accent)]"
        >
          <span className="inline-flex items-center gap-2.5">
            <MagnifyingGlass size={18} />
            <span>Tìm mô phỏng, bài Python, trường ĐH...</span>
          </span>
          <kbd className="rounded-md border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-0.5 font-mono text-xs">
            ⌘K
          </kbd>
        </button>
      )}

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[70] flex items-start justify-center px-3 pt-[10vh] sm:px-6">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            />

            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Tìm kiếm toàn hệ sinh thái TeenSchools"
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
              className="glass-tray relative z-10 w-full max-w-2xl"
            >
              <div className="glass-core liquid-glass overflow-hidden">
                {/* Search Input Row */}
                <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3.5">
                  <MagnifyingGlass size={20} className="shrink-0 text-[var(--accent)]" />
                  <input
                    ref={inputRef}
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={`Tìm trong ${catalog.length} học liệu (mô phỏng, Python, 61 trường ĐH...)`}
                    aria-label="Từ khóa tìm kiếm"
                    className="min-w-0 flex-1 border-0 bg-transparent text-sm text-[var(--fg)] outline-none placeholder:text-[var(--fg-dim)]"
                  />
                  <button
                    type="button"
                    aria-label="Đóng tìm kiếm"
                    onClick={() => setOpen(false)}
                    className="btn-icon-only !h-8 !w-8 !min-h-[32px] !min-w-[32px]"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Category Filter Chips */}
                <div className="glass-scroll flex items-center gap-1.5 overflow-x-auto border-b border-[var(--border)] px-4 py-2.5">
                  {CATEGORIES.map((c) => {
                    const active = cat === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCat(c.id)}
                        className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                          active
                            ? "bg-[var(--accent)] text-[var(--accent-ink)]"
                            : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                        }`}
                      >
                        {c.label}
                      </button>
                    );
                  })}
                </div>

                {/* Results List */}
                <div className="glass-scroll max-h-[52vh] overflow-y-auto p-2">
                  {filtered.length === 0 ? (
                    <div className="py-10 text-center text-sm text-[var(--fg-muted)]">
                      Không tìm thấy kết quả phù hợp với “{query}”.
                    </div>
                  ) : (
                    <ul role="listbox" className="space-y-1">
                      {filtered.map((item) => {
                        const Icon = CAT_ICON[item.cat];
                        const hovered = hoverId === item.id;
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={hovered}
                              onMouseEnter={() => setHoverId(item.id)}
                              onMouseLeave={() => setHoverId(null)}
                              onClick={() => handleSelect(item.to)}
                              className="relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[var(--surface-raised)]"
                            >
                              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-glass)] bg-[var(--accent-soft)] text-[var(--accent)]">
                                <Icon size={17} />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold text-[var(--fg)]">
                                  {item.title}
                                </span>
                                <span className="block truncate text-xs text-[var(--fg-muted)]">
                                  {item.sub}
                                </span>
                              </span>
                              <span className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--signal)]">
                                {item.badge}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

export default SearchCard;
