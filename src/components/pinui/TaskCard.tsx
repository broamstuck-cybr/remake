"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { animate, AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react";
import "./task-card.css";

/**
 * Task Card — restored from PinUI `registry/task-card/TaskCard.tsx` (MIT).
 *
 * The subtasks hang off one connector tree: a trunk that curves into the last
 * row and a branch to every checkbox, drawn as a single SVG whose strokes are
 * snapped to whole device pixels, so at 125% or 150% display scaling no
 * segment paints heavier than another.
 */

type Tone = "red" | "orange" | "blue" | "gray" | "amber" | "violet" | "green";
type Option = { name: string; tone: Tone };

export interface TaskCardItem {
  id: string;
  title: string;
  meta?: string;
  done: boolean;
}

export type TaskCardSubtask = { label: string; done: boolean };
export type TaskCardPerson = { name: string; avatar?: string; color?: string };

export interface TaskCardProps {
  theme?: "light" | "dark";
  title?: string;
  tasks?: TaskCardItem[];
  onToggle?: (id: string) => void;
  subtasks?: TaskCardSubtask[];
  priority?: string;
  status?: string;
  people?: TaskCardPerson[];
  /** Fired whenever anything on the card changes. */
  onChange?: (state: { subtasks: TaskCardSubtask[]; priority: string; status: string }) => void;
}

const PRIORITY: Option[] = [
  { name: "Khẩn cấp", tone: "red" },
  { name: "Cao", tone: "orange" },
  { name: "Trung bình", tone: "blue" },
  { name: "Thấp", tone: "gray" },
];
const STATUS: Option[] = [
  { name: "Cần làm", tone: "gray" },
  { name: "Đang làm", tone: "amber" },
  { name: "Chờ duyệt", tone: "violet" },
  { name: "Hoàn thành", tone: "green" },
];

const DEFAULT_SUBTASKS: TaskCardSubtask[] = [
  { label: "Ôn Python cơ bản", done: true },
  { label: "Thực hành mô phỏng", done: true },
  { label: "Luyện đề 15 phút", done: true },
  { label: "Hoàn thành hồ sơ", done: false },
];

const DEFAULT_PEOPLE: TaskCardPerson[] = [
  { name: "Minh Anh", color: "#b6e3f4" },
  { name: "Gia Bảo", color: "#d1d4f9" },
  { name: "Khánh Linh", color: "#ffd5dc" },
];

const SPRING: Transition = { type: "spring", stiffness: 500, damping: 36 };
const SOFT: Transition = { type: "spring", stiffness: 260, damping: 30 };
const EASE_OUT = [0.22, 1, 0.36, 1] as const;

/* checkbox and row geometry, shared with the tree so each branch lands exactly on its ring */
const CHECK = { size: 18, view: 20, r: 8.9, stroke: 1.4 };
const ROW = { x: 22, pad: 2, h: 36 };
const FILL_R = 9.6;
const RING_EDGE = ROW.x + ROW.pad + CHECK.size / 2 - (CHECK.r + CHECK.stroke / 2) * (CHECK.size / CHECK.view);
/* branches end half a pixel under the ring's stroke: the ring paints on top, so the join is seamless */
const TREE = { top: 10, radius: 8, reach: RING_EDGE + 0.5 };

function useResolvedTheme(explicit?: "light" | "dark"): "light" | "dark" {
  const [docTheme, setDocTheme] = useState<"light" | "dark">(() => {
    if (typeof document === "undefined") return "dark";
    return document.documentElement.dataset.theme === "light" ? "light" : "dark";
  });

  useEffect(() => {
    if (explicit || typeof document === "undefined") return;
    const read = () => setDocTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, [explicit]);

  return explicit ?? docTheme;
}

function Check({ done, delay, reduced }: { done: boolean; delay: number; reduced: boolean | null }) {
  return (
    <svg viewBox={`0 0 ${CHECK.view} ${CHECK.view}`} width={CHECK.size} height={CHECK.size} className="ptask__check" aria-hidden>
      <circle className="ptask__ring" cx="10" cy="10" r={CHECK.r} fill="none" strokeWidth={CHECK.stroke} />
      <motion.circle
        className="ptask__fill"
        cx="10"
        cy="10"
        initial={{ r: 0 }}
        animate={{ r: done ? FILL_R : 0 }}
        transition={reduced ? { duration: 0 } : done ? { ...SPRING, delay } : { duration: 0.18, ease: "easeIn", delay: 0.05 }}
      />
      <motion.path
        className="ptask__tick"
        d="M6.3 10.2l2.45 2.45 5-5.1"
        fill="none"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: done ? 1 : 0 }}
        transition={reduced ? { duration: 0 } : done ? { duration: 0.26, ease: "easeOut", delay: delay + 0.08 } : { duration: 0.12, ease: "easeIn" }}
      />
    </svg>
  );
}

/** A pill that opens a menu of options; its label slides over and its width follows. */
function PillSelect({
  label,
  value,
  options,
  open,
  onOpen,
  onClose,
  onPick,
  reduced,
}: {
  label: string;
  value: string;
  options: Option[];
  open: boolean;
  onOpen: () => void;
  onClose: (restore?: boolean) => void;
  onPick: (name: string) => void;
  reduced: boolean | null;
}) {
  const tone = options.find((o) => o.name === value)?.tone ?? "gray";
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>("[role=menuitemradio]") ?? []);
    (items.find((i) => i.getAttribute("aria-checked") === "true") ?? items[0])?.focus({ preventScroll: true });
  }, [open]);

  const onMenuKey = (e: ReactKeyboardEvent) => {
    const step = ({ ArrowDown: 1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (!step) return;
    e.preventDefault();
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLButtonElement>("[role=menuitemradio]") ?? []);
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(i + step + items.length) % items.length]?.focus();
  };

  return (
    <div className="ptask__dd" data-dd>
      <motion.button
        ref={triggerRef}
        type="button"
        className="ptask__pill"
        data-tone={tone}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${label}: ${value}`}
        onClick={() => (open ? onClose() : onOpen())}
        layout={!reduced}
        transition={SPRING}
      >
        <span className="ptask__pillLabel">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={value}
              initial={reduced ? false : { y: 6, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduced ? { opacity: 0 } : { y: -6, opacity: 0, transition: { duration: 0.1, ease: "easeIn" } }}
              transition={SPRING}
            >
              {value}
            </motion.span>
          </AnimatePresence>
        </span>
        <motion.svg
          viewBox="0 0 24 24"
          className="ptask__chev"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
          layout={!reduced ? "position" : false}
          animate={{ rotate: open ? 180 : 0 }}
          transition={SPRING}
        >
          <path d="m6 9 6 6 6-6" />
        </motion.svg>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={menuRef}
            className="ptask__menu"
            role="menu"
            aria-label={label}
            onKeyDown={onMenuKey}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { ...SPRING, opacity: { duration: 0.14, ease: "easeOut" } } }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: -2, transition: { duration: 0.1, ease: "easeIn" } }}
          >
            {options.map((o) => (
              <button
                key={o.name}
                type="button"
                role="menuitemradio"
                aria-checked={o.name === value}
                className="ptask__item"
                data-tone={o.tone}
                onClick={() => {
                  onPick(o.name);
                  onClose(true);
                  triggerRef.current?.focus({ preventScroll: true });
                }}
              >
                <span className="ptask__dot" />
                <span className="ptask__itemName">{o.name}</span>
                <svg viewBox="0 0 24 24" className="ptask__tickmark" data-on={o.name === value || undefined} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function TaskCard({
  theme,
  title = "Danh sách mục tiêu",
  tasks: externalTasks,
  onToggle,
  subtasks = DEFAULT_SUBTASKS,
  priority: initialPriority = "Khẩn cấp",
  status: initialStatus = "Đang làm",
  people = DEFAULT_PEOPLE,
  onChange,
}: TaskCardProps) {
  const resolvedTheme = useResolvedTheme(theme);
  const reduced = useReducedMotion();
  const uid = useId();
  const isControlled = externalTasks !== undefined;
  const [internalTasks, setInternalTasks] = useState(() => subtasks.map((t) => ({ ...t })));
  const [priority, setPriority] = useState(initialPriority);
  const [status, setStatus] = useState(initialStatus);
  const [openKey, setOpenKey] = useState<"more" | "priority" | "status" | null>(null);
  const [failed, setFailed] = useState<Set<number>>(() => new Set());

  const shownRef = useRef({ done: 0, pct: 0 });
  const doneRef = useRef<HTMLSpanElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const first = useRef(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const treeRef = useRef<SVGSVGElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);
  const [tree, setTree] = useState<{ trunk: string; branches: string[]; w: number } | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const activeRows: { id: string; label: string; meta?: string; done: boolean }[] = isControlled
    ? externalTasks.map((t) => ({ id: t.id, label: t.title, meta: t.meta, done: t.done }))
    : internalTasks.map((t, i) => ({ id: `${uid}-${i}`, label: t.label, done: t.done }));

  const total = activeRows.length;
  const done = activeRows.filter((t) => t.done).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const allDone = total > 0 && done === total;

  /* sync status automatically with completion */
  useEffect(() => {
    if (allDone) setStatus("Hoàn thành");
    else setStatus((s) => (s === "Hoàn thành" ? "Đang làm" : s));
  }, [allDone]);

  /* the counters roll to their new values */
  useEffect(() => {
    const delay = first.current ? 0.25 : 0;
    first.current = false;
    const opts = { duration: reduced ? 0 : 0.45, delay: reduced ? 0 : delay, ease: EASE_OUT };
    const write = (el: HTMLSpanElement | null, v: number) => {
      const t = String(Math.round(v));
      if (el && el.textContent !== t) el.textContent = t;
    };
    const a = animate(shownRef.current.done, done, {
      ...opts,
      onUpdate: (v) => write(doneRef.current, (shownRef.current.done = v)),
    });
    const b = animate(shownRef.current.pct, pct, {
      ...opts,
      onUpdate: (v) => write(pctRef.current, (shownRef.current.pct = v)),
    });
    return () => {
      a.stop();
      b.stop();
    };
  }, [done, pct, reduced]);

  useEffect(() => {
    onChangeRef.current?.({
      subtasks: activeRows.map((r) => ({ label: r.label, done: r.done })),
      priority,
      status,
    });
  }, [internalTasks, externalTasks, priority, status]);

  const commitInternal = useCallback((next: TaskCardSubtask[]) => {
    setInternalTasks(next);
  }, []);

  const rows = activeRows.length;
  const layoutTree = useCallback(() => {
    const svg = treeRef.current;
    if (!svg || rows === 0) {
      setTree(null);
      return;
    }
    const dpr = window.devicePixelRatio || 1;
    const k = Math.max(1, Math.round(dpr));
    const w = k / dpr;
    const o = svg.getBoundingClientRect();
    const crisp = (pos: number, origin: number) => (Math.round((origin + pos) * dpr - k / 2) + k / 2) / dpr - origin;
    const x = crisp(0.5, o.left);
    const ys = Array.from({ length: rows }, (_, i) => crisp(TREE.top + ROW.h * i + ROW.h / 2, o.top));
    const yl = ys[ys.length - 1] ?? 0;
    const r = TREE.radius;
    const next = {
      trunk: `M${x} 0V${yl - r}A${r} ${r} 0 0 0 ${x + r} ${yl}H${TREE.reach}`,
      branches: ys.slice(0, -1).map((y) => `M${x} ${y}H${TREE.reach}`),
      w,
    };
    setTree((prev) =>
      prev && prev.w === next.w && prev.trunk === next.trunk && prev.branches.join() === next.branches.join() ? prev : next,
    );
  }, [rows]);

  useLayoutEffect(() => {
    layoutTree();
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(layoutTree);
    });
    if (rootRef.current) ro.observe(rootRef.current);
    addEventListener("resize", layoutTree);
    document.fonts?.ready.then(() => layoutTree());
    let mq: MediaQueryList | null = null;
    const watch = () => {
      mq = matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      mq.addEventListener("change", onScale, { once: true });
    };
    const onScale = () => {
      layoutTree();
      watch();
    };
    watch();
    const t = setTimeout(layoutTree, 700);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
      removeEventListener("resize", layoutTree);
      mq?.removeEventListener("change", onScale);
      clearTimeout(t);
    };
  }, [layoutTree]);

  useEffect(() => {
    if (!openKey) return;
    const away = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!rootRef.current?.contains(t) || !t.closest?.("[data-dd]")) setOpenKey(null);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenKey(null);
      if (openKey === "more") moreRef.current?.focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [openKey]);

  useEffect(() => {
    if (openKey === "more") moreMenuRef.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }, [openKey]);

  const enter = (i: number) => ({
    initial: reduced ? false : ({ opacity: 0, y: 5 } as const),
    animate: { opacity: 1, y: 0 },
    transition: { ...SOFT, opacity: { duration: 0.35, ease: EASE_OUT, delay: 0.08 + i * 0.035 }, delay: 0.08 + i * 0.035 },
  });

  const moreKey = (e: ReactKeyboardEvent) => {
    const step = ({ ArrowDown: 1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (!step) return;
    e.preventDefault();
    const items = Array.from(moreMenuRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(i + step + items.length) % items.length]?.focus();
  };

  const handleMarkAll = () => {
    if (isControlled) {
      externalTasks.filter((t) => !t.done).forEach((t) => onToggle?.(t.id));
    } else {
      commitInternal(internalTasks.map((t) => ({ ...t, done: true })));
    }
    setOpenKey(null);
    moreRef.current?.focus({ preventScroll: true });
  };

  const handleReset = () => {
    if (isControlled) {
      externalTasks.filter((t) => t.done).forEach((t) => onToggle?.(t.id));
    } else {
      commitInternal(subtasks.map((t) => ({ ...t })));
    }
    setOpenKey(null);
    moreRef.current?.focus({ preventScroll: true });
  };

  return (
    <div ref={rootRef} className="ptask" data-theme={resolvedTheme}>
      <motion.section
        className="ptask__card"
        aria-label={title}
        initial={reduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...SOFT, opacity: { duration: 0.35, ease: EASE_OUT } }}
      >
        <motion.header className="ptask__head" {...enter(0)}>
          <div className="ptask__brand">
            <span className="ptask__logo" aria-hidden>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
                <path d="M12 2.6l8.15 4.7v9.4L12 21.4l-8.15-4.7V7.3z" />
                <circle cx="12" cy="12" r="3.4" />
              </svg>
            </span>
            <h3 className="ptask__title">{title}</h3>
          </div>

          <div className="ptask__dd" data-dd>
            <button
              ref={moreRef}
              type="button"
              className="ptask__icon"
              aria-haspopup="menu"
              aria-expanded={openKey === "more"}
              aria-label="Tuỳ chọn thêm"
              onClick={() => setOpenKey((k) => (k === "more" ? null : "more"))}
            >
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                <circle cx="5" cy="12" r="1.8" />
                <circle cx="12" cy="12" r="1.8" />
                <circle cx="19" cy="12" r="1.8" />
              </svg>
            </button>
            <AnimatePresence>
              {openKey === "more" && (
                <motion.div
                  ref={moreMenuRef}
                  className="ptask__menu ptask__menu--right"
                  role="menu"
                  aria-label="Tuỳ chọn thêm"
                  onKeyDown={moreKey}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0, transition: { ...SPRING, opacity: { duration: 0.14, ease: "easeOut" } } }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.98, y: -2, transition: { duration: 0.1, ease: "easeIn" } }}
                >
                  <button type="button" role="menuitem" className="ptask__item" onClick={handleMarkAll}>
                    <svg viewBox="0 0 24 24" className="ptask__itemIcon" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <circle cx="12" cy="12" r="9" />
                      <path d="m8.5 12.5 2.5 2.5 4.5-5" />
                    </svg>
                    Hoàn thành tất cả
                  </button>
                  <button type="button" role="menuitem" className="ptask__item" onClick={handleReset}>
                    <svg viewBox="0 0 24 24" className="ptask__itemIcon" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                      <path d="M3 3v5h5" />
                    </svg>
                    Đặt lại danh sách
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.header>

        <motion.div className="ptask__progressRow" {...enter(1)}>
          <div
            className="ptask__progress"
            role="progressbar"
            aria-label="Tiến độ hoàn thành"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
          >
            <svg viewBox="0 0 24 24" className="ptask__progressIcon" data-done={allDone || undefined} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <circle cx="12" cy="12" r="9.2" />
              <path d="m8.4 12.3 2.5 2.5 4.8-5" />
            </svg>
            <span className="ptask__count">
              <span ref={doneRef}>0</span> / {total}
            </span>
            <span className="ptask__track">
              <motion.span
                className="ptask__bar"
                initial={{ width: "0%" }}
                animate={{ width: `${pct}%` }}
                transition={reduced ? { duration: 0 } : { ...SOFT, delay: first.current ? 0.25 : 0 }}
              />
            </span>
            <span className="ptask__pct">
              <span ref={pctRef}>0</span>%
            </span>
          </div>
        </motion.div>

        <ul className="ptask__tasks" aria-label="Danh sách mục tiêu">
          <svg
            ref={treeRef}
            className="ptask__tree"
            width={TREE.reach}
            height={TREE.top + ROW.h * activeRows.length}
            aria-hidden
          >
            {tree && (
              <>
                <motion.path
                  className="ptask__line"
                  d={tree.trunk}
                  strokeWidth={tree.w}
                  initial={reduced ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.14 }}
                />
                {tree.branches.map((d, i) => (
                  <motion.path
                    key={i}
                    className="ptask__line"
                    d={d}
                    strokeWidth={tree.w}
                    initial={reduced ? false : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.25, ease: EASE_OUT, delay: 0.22 + i * 0.06 }}
                  />
                ))}
              </>
            )}
          </svg>
          {activeRows.map((t, i) => (
            <li key={t.id} className="ptask__task">
              <motion.button
                type="button"
                role="checkbox"
                aria-checked={t.done}
                className="ptask__row"
                style={{ left: ROW.x, paddingLeft: ROW.pad }}
                onClick={() => {
                  if (isControlled) {
                    onToggle?.(t.id);
                  } else {
                    commitInternal(internalTasks.map((x, j) => (j === i ? { ...x, done: !x.done } : x)));
                  }
                }}
                {...enter(2 + i)}
              >
                <span className="ptask__rowLeft">
                  <Check done={t.done} delay={first.current ? 0.3 + i * 0.05 : 0} reduced={reduced} />
                  <span className={`ptask__label${t.done ? " ptask__label--done" : ""}`}>{t.label}</span>
                </span>
                {t.meta && <span className="ptask__meta">{t.meta}</span>}
              </motion.button>
            </li>
          ))}
        </ul>

        <div className="ptask__props">
          <motion.div className="ptask__prop" {...enter(2 + activeRows.length)}>
            <span className="ptask__propName">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path className="ptask__iconFill" d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                <path d="M4 22v-7" />
              </svg>
              Mức ưu tiên
            </span>
            <PillSelect
              label="Mức ưu tiên"
              value={priority}
              options={PRIORITY}
              open={openKey === "priority"}
              onOpen={() => setOpenKey("priority")}
              onClose={() => setOpenKey(null)}
              onPick={setPriority}
              reduced={reduced}
            />
          </motion.div>

          <motion.div className="ptask__prop" {...enter(3 + activeRows.length)}>
            <span className="ptask__propName">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 22h14M5 2h14" />
                <path className="ptask__iconFill" d="M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22" />
                <path className="ptask__iconFill" d="M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2" />
              </svg>
              Trạng thái
            </span>
            <PillSelect
              label="Trạng thái"
              value={status}
              options={STATUS}
              open={openKey === "status"}
              onOpen={() => setOpenKey("status")}
              onClose={() => setOpenKey(null)}
              onPick={setStatus}
              reduced={reduced}
            />
          </motion.div>
        </div>

        <ul className="ptask__people" aria-label="Nhóm học tập">
          {people.map((p, i) => (
            <motion.li key={p.name} className="ptask__person" {...enter(4 + activeRows.length + i)}>
              <span className="ptask__avatar" style={{ background: p.color ?? "#e4e4e7" }}>
                {p.avatar && !failed.has(i) ? (
                  <img alt="" width={27} height={27} src={p.avatar} onError={() => setFailed((s) => new Set(s).add(i))} />
                ) : (
                  p.name[0]
                )}
              </span>
              {p.name}
            </motion.li>
          ))}
        </ul>
      </motion.section>
    </div>
  );
}

export default TaskCard;
