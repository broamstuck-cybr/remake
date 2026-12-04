import { CheckCircle } from "@phosphor-icons/react";
import { motion } from "motion/react";

/**
 * Ported & adapted from PinUI `registry/task-card/TaskCard.tsx` (MIT):
 * Interactive checklist card with SVG connector tree trunk & branches,
 * spring ring fill + drawn tick, and animated progress pill.
 */
export interface TaskCardItem {
  id: string;
  title: string;
  meta?: string;
  done: boolean;
}

export interface TaskCardProps {
  title?: string;
  tasks: TaskCardItem[];
  onToggle: (id: string) => void;
}

const SPRING = { type: "spring", stiffness: 480, damping: 34 } as const;

export function TaskCard({
  title = "Danh sách mục tiêu",
  tasks,
  onToggle,
}: TaskCardProps) {
  const total = tasks.length;
  const doneCount = tasks.filter((t) => t.done).length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
  const allDone = total > 0 && doneCount === total;

  return (
    <section aria-label={title} className="liquid-glass rounded-3xl p-5 sm:p-6">
      {/* Header + Progress pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <CheckCircle size={18} weight={allDone ? "fill" : "regular"} />
          </span>
          <h3 className="text-base font-bold text-[var(--fg)]">{title}</h3>
        </div>

        <div
          role="progressbar"
          aria-label="Tiến độ hoàn thành"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          className="inline-flex items-center gap-2.5 rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-3 py-1.5 text-xs"
        >
          <span className="font-mono font-semibold text-[var(--fg-muted)] tabular-nums">
            {doneCount}/{total}
          </span>
          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-[var(--border)]">
            <motion.span
              className="block h-full rounded-full bg-[var(--accent)]"
              initial={false}
              animate={{ width: `${pct}%` }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
            />
          </span>
          <span className="font-mono font-bold text-[var(--accent)] tabular-nums">{pct}%</span>
        </div>
      </div>

      {/* Subtask list with SVG tree connector */}
      <div className="relative mt-4 pl-6">
        {/* Vertical trunk line */}
        {tasks.length > 0 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-2 bottom-6 left-2.5 w-px bg-[var(--border-glass)]"
          />
        )}

        <ul className="space-y-1.5">
          {tasks.map((task) => (
            <li key={task.id} className="relative">
              {/* Branch curve */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 -left-3.5 h-3 w-3.5 -translate-y-full rounded-bl-lg border-b border-l border-[var(--border-glass)]"
              />
              <button
                type="button"
                role="checkbox"
                aria-checked={task.done}
                onClick={() => onToggle(task.id)}
                className="group flex w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[var(--surface-raised)]"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <svg viewBox="0 0 20 20" width="18" height="18" className="shrink-0" aria-hidden="true">
                    <circle
                      cx="10"
                      cy="10"
                      r="8.5"
                      fill="none"
                      stroke="var(--border-glass)"
                      strokeWidth="1.5"
                    />
                    <motion.circle
                      cx="10"
                      cy="10"
                      r="9"
                      fill="var(--accent)"
                      initial={false}
                      animate={{ scale: task.done ? 1 : 0 }}
                      transition={SPRING}
                      style={{ transformOrigin: "10px 10px" }}
                    />
                    <motion.path
                      d="M6.2 10.2l2.4 2.4 5.2-5.2"
                      fill="none"
                      stroke="var(--accent-ink)"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={false}
                      animate={{ pathLength: task.done ? 1 : 0, opacity: task.done ? 1 : 0 }}
                      transition={{ duration: 0.22 }}
                    />
                  </svg>
                  <span
                    className={`truncate text-sm font-medium transition-colors ${
                      task.done ? "text-[var(--fg-dim)] line-through" : "text-[var(--fg)]"
                    }`}
                  >
                    {task.title}
                  </span>
                </span>

                {task.meta && (
                  <span className="shrink-0 font-mono text-[11px] text-[var(--fg-muted)]">
                    {task.meta}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default TaskCard;
