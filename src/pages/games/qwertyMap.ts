export type FingerZone =
  | "lp"
  | "lr"
  | "lm"
  | "li"
  | "th"
  | "ri"
  | "rm"
  | "rr"
  | "rp";

export interface QwertyKeyDef {
  id: string;
  label: string;
  shiftLabel?: string;
  width?: number;
  zone: FingerZone;
  side: "left" | "right" | "thumb";
}

export const FINGER_ZONE_META: Record<
  FingerZone,
  { label: string; bg: string; border: string }
> = {
  lp: {
    label: "Út trái",
    bg: "rgba(235, 122, 112, 0.14)",
    border: "rgba(235, 122, 112, 0.42)",
  },
  lr: {
    label: "Áp út trái",
    bg: "rgba(232, 180, 84, 0.14)",
    border: "rgba(232, 180, 84, 0.42)",
  },
  lm: {
    label: "Giữa trái",
    bg: "rgba(91, 196, 138, 0.14)",
    border: "rgba(91, 196, 138, 0.42)",
  },
  li: {
    label: "Trỏ trái",
    bg: "rgba(104, 196, 176, 0.16)",
    border: "rgba(104, 196, 176, 0.45)",
  },
  th: {
    label: "Ngón cái",
    bg: "rgba(255, 255, 255, 0.08)",
    border: "var(--border-glass)",
  },
  ri: {
    label: "Trỏ phải",
    bg: "rgba(86, 178, 212, 0.16)",
    border: "rgba(86, 178, 212, 0.45)",
  },
  rm: {
    label: "Giữa phải",
    bg: "rgba(91, 196, 138, 0.14)",
    border: "rgba(91, 196, 138, 0.42)",
  },
  rr: {
    label: "Áp út phải",
    bg: "rgba(232, 180, 84, 0.14)",
    border: "rgba(232, 180, 84, 0.42)",
  },
  rp: {
    label: "Út phải",
    bg: "rgba(235, 122, 112, 0.14)",
    border: "rgba(235, 122, 112, 0.42)",
  },
};

export const FINGER_LEGEND_ORDER: FingerZone[] = [
  "lp",
  "lr",
  "lm",
  "li",
  "th",
  "ri",
  "rm",
  "rr",
  "rp",
];

export const QWERTY_ROWS: QwertyKeyDef[][] = [
  [
    { id: "`", label: "`", shiftLabel: "~", zone: "lp", side: "left" },
    { id: "1", label: "1", shiftLabel: "!", zone: "lp", side: "left" },
    { id: "2", label: "2", shiftLabel: "@", zone: "lr", side: "left" },
    { id: "3", label: "3", shiftLabel: "#", zone: "lm", side: "left" },
    { id: "4", label: "4", shiftLabel: "$", zone: "li", side: "left" },
    { id: "5", label: "5", shiftLabel: "%", zone: "li", side: "left" },
    { id: "6", label: "6", shiftLabel: "^", zone: "ri", side: "right" },
    { id: "7", label: "7", shiftLabel: "&", zone: "ri", side: "right" },
    { id: "8", label: "8", shiftLabel: "*", zone: "rm", side: "right" },
    { id: "9", label: "9", shiftLabel: "(", zone: "rr", side: "right" },
    { id: "0", label: "0", shiftLabel: ")", zone: "rp", side: "right" },
    { id: "-", label: "-", shiftLabel: "_", zone: "rp", side: "right" },
    { id: "=", label: "=", shiftLabel: "+", zone: "rp", side: "right" },
    { id: "Backspace", label: "Xóa", width: 2, zone: "rp", side: "right" },
  ],
  [
    { id: "Tab", label: "Tab", width: 1.5, zone: "lp", side: "left" },
    { id: "q", label: "Q", zone: "lp", side: "left" },
    { id: "w", label: "W", zone: "lr", side: "left" },
    { id: "e", label: "E", zone: "lm", side: "left" },
    { id: "r", label: "R", zone: "li", side: "left" },
    { id: "t", label: "T", zone: "li", side: "left" },
    { id: "y", label: "Y", zone: "ri", side: "right" },
    { id: "u", label: "U", zone: "ri", side: "right" },
    { id: "i", label: "I", zone: "rm", side: "right" },
    { id: "o", label: "O", zone: "rr", side: "right" },
    { id: "p", label: "P", zone: "rp", side: "right" },
    { id: "[", label: "[", shiftLabel: "{", zone: "rp", side: "right" },
    { id: "]", label: "]", shiftLabel: "}", zone: "rp", side: "right" },
    { id: "\\", label: "\\", shiftLabel: "|", width: 1.5, zone: "rp", side: "right" },
  ],
  [
    { id: "Caps", label: "Caps", width: 1.75, zone: "lp", side: "left" },
    { id: "a", label: "A", zone: "lp", side: "left" },
    { id: "s", label: "S", zone: "lr", side: "left" },
    { id: "d", label: "D", zone: "lm", side: "left" },
    { id: "f", label: "F", zone: "li", side: "left" },
    { id: "g", label: "G", zone: "li", side: "left" },
    { id: "h", label: "H", zone: "ri", side: "right" },
    { id: "j", label: "J", zone: "ri", side: "right" },
    { id: "k", label: "K", zone: "rm", side: "right" },
    { id: "l", label: "L", zone: "rr", side: "right" },
    { id: ";", label: ";", shiftLabel: ":", zone: "rp", side: "right" },
    { id: "'", label: "'", shiftLabel: '"', zone: "rp", side: "right" },
    { id: "Enter", label: "Enter", width: 2.25, zone: "rp", side: "right" },
  ],
  [
    { id: "LShift", label: "Shift", width: 2.25, zone: "lp", side: "left" },
    { id: "z", label: "Z", zone: "lp", side: "left" },
    { id: "x", label: "X", zone: "lr", side: "left" },
    { id: "c", label: "C", zone: "lm", side: "left" },
    { id: "v", label: "V", zone: "li", side: "left" },
    { id: "b", label: "B", zone: "li", side: "left" },
    { id: "n", label: "N", zone: "ri", side: "right" },
    { id: "m", label: "M", zone: "ri", side: "right" },
    { id: ",", label: ",", shiftLabel: "<", zone: "rm", side: "right" },
    { id: ".", label: ".", shiftLabel: ">", zone: "rr", side: "right" },
    { id: "/", label: "/", shiftLabel: "?", zone: "rp", side: "right" },
    { id: "RShift", label: "Shift", width: 2.75, zone: "rp", side: "right" },
  ],
  [
    { id: "Space", label: "Space", width: 7.5, zone: "th", side: "thumb" },
  ],
];

const SHIFT_TO_BASE: Record<string, string> = {
  "~": "`",
  "!": "1",
  "@": "2",
  "#": "3",
  $: "4",
  "%": "5",
  "^": "6",
  "&": "7",
  "*": "8",
  "(": "9",
  ")": "0",
  _: "-",
  "+": "=",
  "{": "[",
  "}": "]",
  "|": "\\",
  ":": ";",
  '"': "'",
  "<": ",",
  ">": ".",
  "?": "/",
};

const KEY_SIDE_MAP = new Map<string, "left" | "right" | "thumb">();
for (const row of QWERTY_ROWS) {
  for (const key of row) {
    KEY_SIDE_MAP.set(key.id, key.side);
  }
}

export function stripVietnameseDiacritics(ch: string): string {
  return ch
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

export interface TargetKeyHighlight {
  keyId: string | null;
  shiftKey: "LShift" | "RShift" | null;
}

export function resolveTargetKey(targetChar: string | undefined): TargetKeyHighlight {
  if (!targetChar) return { keyId: null, shiftKey: null };
  if (targetChar === " ") return { keyId: "Space", shiftKey: null };
  if (targetChar === "\n") return { keyId: "Enter", shiftKey: null };
  if (targetChar === "\t") return { keyId: "Tab", shiftKey: null };

  if (SHIFT_TO_BASE[targetChar]) {
    const base = SHIFT_TO_BASE[targetChar];
    const side = KEY_SIDE_MAP.get(base);
    return {
      keyId: base,
      shiftKey: side === "left" ? "RShift" : "LShift",
    };
  }

  const stripped = stripVietnameseDiacritics(targetChar);
  const lower = stripped.toLowerCase();
  const needsShift = stripped !== lower && /^[a-z]$/i.test(stripped);

  if (KEY_SIDE_MAP.has(lower)) {
    const side = KEY_SIDE_MAP.get(lower);
    return {
      keyId: lower,
      shiftKey: needsShift ? (side === "left" ? "RShift" : "LShift") : null,
    };
  }

  return { keyId: null, shiftKey: null };
}
