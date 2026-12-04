import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Moon, Sun } from "@phosphor-icons/react";
import { getTheme, setTheme } from "../../lib/storage";
import type { ThemeMode } from "../../types";

/**
 * Ported & adapted from PinUI `theme-switch`:
 * Compact droplet/ripple theme toggle synced cleanly with `getTheme()` / `setTheme()`
 * and cross-instance `ts:theme-change` events.
 */
export interface ThemeSwitchProps {
  compact?: boolean;
  onChange?: (mode: ThemeMode) => void;
  className?: string;
}

export function ThemeSwitch({ compact = true, onChange, className = "" }: ThemeSwitchProps) {
  const [mode, setMode] = useState<ThemeMode>(() => getTheme());
  const [rippling, setRippling] = useState(false);

  useEffect(() => {
    const onSync = (e: Event) => {
      const next = (e as CustomEvent<{ mode: ThemeMode }>).detail?.mode;
      if (next === "dark" || next === "light") setMode(next);
    };
    window.addEventListener("ts:theme-change", onSync);
    return () => window.removeEventListener("ts:theme-change", onSync);
  }, []);

  const toggle = () => {
    const next: ThemeMode = mode === "dark" ? "light" : "dark";
    setMode(next);
    setTheme(next);
    setRippling(true);
    window.dispatchEvent(new CustomEvent("ts:theme-change", { detail: { mode: next } }));
    onChange?.(next);
    window.setTimeout(() => setRippling(false), 450);
  };

  const isDark = mode === "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Chuyển sang giao diện Sáng" : "Chuyển sang giao diện Tối"}
      title={isDark ? "Giao diện Sáng" : "Giao diện Tối"}
      className={`btn-icon-only relative overflow-hidden ${compact ? "!h-10 !w-10 !min-h-[40px] !min-w-[40px]" : "!h-11 !w-11"} ${className}`}
    >
      {rippling && (
        <motion.span
          aria-hidden="true"
          initial={{ scale: 0.2, opacity: 0.7 }}
          animate={{ scale: 2.6, opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute inset-0 rounded-full bg-[var(--accent)]"
        />
      )}
      <motion.span
        key={mode}
        initial={{ scale: 0.65, rotate: isDark ? -30 : 30, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 460, damping: 24 }}
        className="relative z-10 inline-flex items-center justify-center"
      >
        {isDark ? <Sun size={18} weight="regular" /> : <Moon size={18} weight="regular" />}
      </motion.span>
    </button>
  );
}

export default ThemeSwitch;
