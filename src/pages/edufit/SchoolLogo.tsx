import { useState } from "react";

export interface SchoolLogoProps {
  src: string;
  code: string;
  name: string;
  size?: "sm" | "md";
}

export function SchoolLogo({ src, code, name, size = "sm" }: SchoolLogoProps) {
  const [failed, setFailed] = useState(false);

  const dims = size === "md" ? "h-12 w-12 text-xs" : "h-10 w-10 text-[11px]";
  const initials = code.replace(/[^A-Za-z0-9]/g, "").slice(0, 4) || name.slice(0, 3);

  if (failed || !src) {
    return (
      <div
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center rounded-xl border border-[var(--border-glass)] bg-[var(--accent-soft)] font-mono font-bold tracking-tight text-[var(--accent)] ${dims}`}
      >
        {initials}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`Logo ${name}`}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`shrink-0 rounded-xl border border-[var(--border-glass)] bg-[var(--surface-raised)] object-contain p-1 ${dims}`}
    />
  );
}
