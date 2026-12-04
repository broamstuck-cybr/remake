import { motion } from "motion/react";

/**
 * Ported & adapted from PinUI `registry/file-box/FileBox.tsx` (MIT):
 * 3D oblique interactive SVG folder box holding colourful document folders.
 * Hover or select a folder to pull it up out of the archival box.
 */
export type FileBoxColor = "green" | "beige" | "pink" | "orange";

export interface FileBoxFolder {
  id: string;
  label: string;
  color: FileBoxColor;
}

export interface FileBoxProps {
  folders: FileBoxFolder[];
  activeId: string;
  onSelectFolder: (id: string) => void;
}

const FOLDER_TONES: Record<FileBoxColor, { back: string; front: string; tab: string }> = {
  green: {
    back: "color-mix(in oklch, var(--signal) 78%, var(--bg))",
    front: "var(--signal)",
    tab: "var(--signal)",
  },
  beige: {
    back: "color-mix(in oklch, var(--accent) 55%, var(--surface-raised))",
    front: "color-mix(in oklch, var(--accent) 72%, var(--surface))",
    tab: "var(--accent)",
  },
  pink: {
    back: "color-mix(in oklch, var(--danger) 72%, var(--bg))",
    front: "var(--danger)",
    tab: "var(--danger)",
  },
  orange: {
    back: "color-mix(in oklch, var(--accent) 82%, var(--bg))",
    front: "var(--accent)",
    tab: "var(--accent)",
  },
};

export function FileBox({ folders, activeId, onSelectFolder }: FileBoxProps) {
  const shown = folders.slice(0, 5);

  return (
    <div className="liquid-glass rounded-3xl p-5 sm:p-6">
      <div className="flex flex-col items-center gap-6 md:flex-row">
        {/* Interactive 3D Oblique SVG File Box */}
        <div className="relative h-56 w-64 shrink-0 select-none">
          <svg
            viewBox="0 0 320 260"
            className="h-full w-full overflow-visible"
            role="group"
            aria-label="Hộp tài liệu phân loại"
          >
            {/* Box Hollow Back */}
            <polygon
              points="46,110 210,60 284,88 120,138"
              fill="var(--bg-elevated)"
              stroke="var(--border-glass)"
              strokeWidth="1.5"
            />
            <polygon
              points="46,110 46,200 120,228 120,138"
              fill="var(--surface)"
              stroke="var(--border-glass)"
              strokeWidth="1.5"
            />

            {/* Folders stacked back-to-front */}
            {shown.map((folder, i) => {
              const active = folder.id === activeId;
              const tone = FOLDER_TONES[folder.color];
              const offsetX = 56 + i * 16;
              const offsetY = 92 - i * 8;
              const tabOffset = 18 + ((i * 34) % 90);

              return (
                <motion.g
                  key={folder.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Chọn thư mục ${folder.label}`}
                  aria-pressed={active}
                  onClick={() => onSelectFolder(folder.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectFolder(folder.id);
                    }
                  }}
                  initial={false}
                  animate={{ y: active ? -26 : 0 }}
                  whileHover={{ y: active ? -30 : -14 }}
                  transition={{ type: "spring", stiffness: 240, damping: 20 }}
                  className="cursor-pointer outline-none"
                >
                  {/* Back panel + Tab */}
                  <path
                    d={`M ${offsetX} ${offsetY + 90} V ${offsetY + 10} Q ${offsetX} ${offsetY} ${offsetX + 8} ${offsetY} H ${offsetX + tabOffset} L ${offsetX + tabOffset + 8} ${offsetY - 11} H ${offsetX + tabOffset + 54} L ${offsetX + tabOffset + 62} ${offsetY} H ${offsetX + 152} Q ${offsetX + 160} ${offsetY} ${offsetX + 160} ${offsetY + 8} V ${offsetY + 90} Z`}
                    fill={tone.back}
                    stroke="var(--border-glass)"
                    strokeWidth="1.2"
                  />
                  {/* Paper sheets peeking out */}
                  <rect
                    x={offsetX + 12}
                    y={offsetY + 5}
                    width="136"
                    height="40"
                    rx="4"
                    fill="var(--fg)"
                    fillOpacity="0.88"
                  />
                  {/* Front flap */}
                  <rect
                    x={offsetX}
                    y={offsetY + 18}
                    width="160"
                    height="72"
                    rx="6"
                    fill={tone.front}
                    fillOpacity={active ? 1 : 0.88}
                    stroke="var(--border-glass)"
                    strokeWidth="1.2"
                  />
                </motion.g>
              );
            })}

            {/* Box Front Wall */}
            <polygon
              points="46,144 120,172 120,236 46,208"
              fill="var(--surface-raised)"
              stroke="var(--border-glass)"
              strokeWidth="1.5"
            />
            <polygon
              points="120,172 284,122 284,186 120,236"
              fill="var(--surface-glass)"
              stroke="var(--border-glass)"
              strokeWidth="1.5"
            />
          </svg>
        </div>

        {/* Folder Pill Buttons */}
        <div className="flex flex-1 flex-col gap-2 w-full">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.15em] text-[var(--fg-dim)]">
            Chọn ngăn tài liệu
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {folders.map((folder) => {
              const active = folder.id === activeId;
              const tone = FOLDER_TONES[folder.color];
              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => onSelectFolder(folder.id)}
                  aria-pressed={active}
                  className={`flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all ${
                    active
                      ? "border-[var(--accent)] bg-[var(--surface-raised)] text-[var(--fg)] shadow-md"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--border-glass)] hover:text-[var(--fg)]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ background: tone.front }}
                  />
                  <span className="truncate">{folder.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default FileBox;
