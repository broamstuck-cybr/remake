import {
  FINGER_LEGEND_ORDER,
  FINGER_ZONE_META,
  QWERTY_ROWS,
  resolveTargetKey,
} from "./qwertyMap";

export interface QwertyKeyboardProps {
  nextChar: string | undefined;
}

export function QwertyKeyboard({ nextChar }: QwertyKeyboardProps) {
  const { keyId, shiftKey } = resolveTargetKey(nextChar);

  return (
    <section aria-label="Bàn phím QWERTY hướng dẫn ngón tay" className="glass-tray">
      <div className="glass-core space-y-3 p-3.5 md:p-4">
        <div className="overflow-x-auto pb-1">
          <div className="mx-auto flex min-w-[560px] max-w-[780px] flex-col gap-1.5 select-none">
            {QWERTY_ROWS.map((row, rIdx) => (
              <div key={rIdx} className="flex justify-center gap-1.5">
                {row.map((key) => {
                  const isActive = key.id === keyId || key.id === shiftKey;
                  const zoneStyle = FINGER_ZONE_META[key.zone];
                  const flexWeight = key.width ?? 1;

                  return (
                    <div
                      key={key.id}
                      style={{
                        flex: `${flexWeight} 1 0%`,
                        backgroundColor: isActive ? "var(--accent)" : zoneStyle.bg,
                        borderColor: isActive ? "var(--accent)" : zoneStyle.border,
                        color: isActive ? "var(--accent-ink)" : "var(--fg)",
                      }}
                      className={`flex h-10 items-center justify-center rounded-xl border px-1.5 text-xs font-semibold transition-transform duration-150 md:h-11 ${
                        isActive ? "scale-[1.04] font-bold shadow-md" : ""
                      }`}
                    >
                      {key.shiftLabel ? (
                        <div className="flex flex-col items-center leading-none">
                          <span className="text-[9px] opacity-75">{key.shiftLabel}</span>
                          <span className="mt-0.5 text-xs">{key.label}</span>
                        </div>
                      ) : (
                        <span className="truncate">{key.label}</span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Finger Zone Legend */}
        <div className="flex flex-wrap items-center justify-center gap-2 border-t border-[var(--border)] pt-2.5">
          {FINGER_LEGEND_ORDER.map((zone) => {
            const meta = FINGER_ZONE_META[zone];
            return (
              <span
                key={zone}
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium text-[var(--fg-muted)]"
                style={{ borderColor: meta.border, backgroundColor: meta.bg }}
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: meta.border }}
                />
                <span>{meta.label}</span>
              </span>
            );
          })}
        </div>
      </div>
    </section>
  );
}
