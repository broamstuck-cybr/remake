import { useEffect, useState } from "react";
// @ts-expect-error JS pixel mascot engine preserved cleanly
import { mountCorgi } from "../../engines/corgiEngine.js";
import { getCorgiVisible } from "../../lib/storage";

/**
 * PixelCorgiBridge
 * Hosts the 32x28 pixel corgi canvas mascot across pages, syncing cleanly with the dock toggle.
 */
export function PixelCorgiBridge() {
  const [visible, setVisible] = useState<boolean>(() => getCorgiVisible());

  useEffect(() => {
    const onToggle = (e: Event) => {
      const custom = e as CustomEvent<{ visible: boolean }>;
      setVisible(custom.detail.visible);
    };
    window.addEventListener("ts:corgi-toggle", onToggle);
    return () => window.removeEventListener("ts:corgi-toggle", onToggle);
  }, []);

  useEffect(() => {
    if (!visible) return;
    const destroy = mountCorgi();
    return () => {
      destroy?.();
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div id="mascot" className="pointer-events-none fixed inset-0 z-[45] overflow-hidden">
      <canvas id="mascotField" className="block h-full w-full" />
      <button
        id="mascotHit"
        type="button"
        aria-label="Tương tác với linh vật Corgi"
        className="pointer-events-auto absolute top-0 left-0 cursor-pointer border-0 bg-transparent p-0"
      />
      <div
        id="mascotSay"
        role="status"
        aria-live="polite"
        className="pointer-events-auto fixed max-w-[240px] rounded-2xl border border-[var(--border-glass)] bg-[var(--surface-glass)] px-3.5 py-2.5 text-xs text-[var(--fg)] opacity-0 shadow-lg backdrop-blur-md transition-opacity duration-300 [&.is-on]:opacity-100 [&_a]:font-semibold [&_a]:text-[var(--accent)] [&_a]:underline"
        style={{
          left: "clamp(12px, calc(var(--dog-x, 120px) - 80px), calc(100vw - 260px))",
          top: "clamp(72px, calc(var(--dog-y, 200px) - 70px), calc(100vh - 110px))",
        }}
      />
    </div>
  );
}
