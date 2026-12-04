import { useState } from "react";
import { Check, Copy, Play } from "@phosphor-icons/react";
import { motion } from "motion/react";

/**
 * Ported & adapted from PinUI `registry/copy-paste-pad/CopyPastePad.tsx` (MIT):
 * Tactile 3-key macro copy-paste pad paired with a clean code snippet display.
 */
export interface CopyPastePadProps {
  code: string;
  language?: string;
  title?: string;
  onRun?: () => void;
}

export function CopyPastePad({
  code,
  language = "python",
  title = "Đoạn mã mẫu",
  onRun,
}: CopyPastePadProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked fallback
    }
  };

  return (
    <section aria-label={title} className="glass-tray w-full">
      <div className="glass-core liquid-glass overflow-hidden">
        {/* Top bar + Tactile 3-Key Macro Pad */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface-raised)] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="rounded-md border border-[var(--border-glass)] bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--accent)]">
              {language}
            </span>
            <span className="text-xs font-semibold text-[var(--fg)]">{title}</span>
          </div>

          {/* 3-Key Macro Pad: ⌘ · C · Run */}
          <div className="flex items-center gap-1.5 rounded-2xl border border-[var(--border-glass)] bg-[var(--bg-elevated)] p-1">
            <span
              aria-hidden="true"
              className="inline-flex h-8 min-w-[34px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 font-mono text-[11px] font-bold text-[var(--fg-muted)] shadow-[0_2px_0_0_var(--border)]"
            >
              ⌘
            </span>
            <motion.button
              type="button"
              whileTap={{ y: 2, scale: 0.96 }}
              onClick={handleCopy}
              aria-label="Sao chép mã"
              title="Sao chép mã"
              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-raised)] px-2.5 font-mono text-xs font-semibold text-[var(--fg)] shadow-[0_2px_0_0_var(--border)] transition-colors hover:border-[var(--accent)]"
            >
              {copied ? <Check size={14} className="text-[var(--ok)]" weight="bold" /> : <Copy size={14} />}
              <span>{copied ? "Đã chép" : "C"}</span>
            </motion.button>
            {onRun && (
              <motion.button
                type="button"
                whileTap={{ y: 2, scale: 0.96 }}
                onClick={onRun}
                aria-label="Chạy đoạn mã"
                title="Chạy thử"
                className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 font-mono text-xs font-bold text-[var(--accent-ink)] shadow-[0_2px_0_0_rgba(0,0,0,0.25)]"
              >
                <Play size={13} weight="fill" />
                <span>Chạy</span>
              </motion.button>
            )}
          </div>
        </div>

        <pre className="glass-scroll m-0 overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[var(--fg)] sm:text-[13px]">
          <code>{code}</code>
        </pre>
      </div>
    </section>
  );
}

export default CopyPastePad;
