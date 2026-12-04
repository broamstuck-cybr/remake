import { useId, useState, type FormEvent } from "react";
import { Envelope, Eye, EyeSlash, Lock, Sparkle, User } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";

/**
 * Ported & adapted from PinUI `halo-sign-in/HaloSignIn.tsx` (MIT):
 * Double-bezel glass sign-in card with a rotating 3-ring halo dot field,
 * drawn emblem, focus-brightened wells, demo instant sign-in & status morph button.
 */
export interface HaloSignInValues {
  name: string;
  email: string;
  grade: string;
}

export interface HaloSignInProps {
  onDemoLogin?: () => void;
  onCustomLogin?: (values: HaloSignInValues) => Promise<void> | void;
  title?: string;
  subtitle?: string;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

const RINGS = [
  { r: 34, n: 18 },
  { r: 44, n: 24 },
  { r: 54, n: 30 },
];

export function HaloSignIn({
  onDemoLogin,
  onCustomLogin,
  title = "Đăng nhập cổng học viên",
  subtitle = "Đồng bộ tiến độ Python, kết quả thi thử và bảng xếp hạng đấu trường",
}: HaloSignInProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [grade, setGrade] = useState("Khối 10");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "done">("idle");

  const uid = useId();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status !== "idle") return;
    setStatus("loading");
    try {
      const payload: HaloSignInValues = {
        name: name.trim() || "Học viên TeenSchools",
        email: email.trim() || "hocvien@teenschools.vn",
        grade,
      };
      if (onCustomLogin) {
        await onCustomLogin(payload);
      } else {
        await new Promise((r) => setTimeout(r, 650));
      }
      setStatus("done");
      window.setTimeout(() => setStatus("idle"), 1400);
    } catch {
      setStatus("idle");
    }
  };

  return (
    <motion.section
      aria-labelledby={`${uid}-title`}
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.75, ease: EASE_OUT }}
      className="glass-tray mx-auto w-full max-w-[420px]"
    >
      <div className="glass-core liquid-glass p-6 sm:p-7">
        {/* Halo Rotating Dot Field + Emblem */}
        <div className="relative mx-auto grid h-28 w-28 place-items-center">
          <motion.svg
            viewBox="-60 -60 120 120"
            className="pointer-events-none absolute inset-0 h-full w-full text-[var(--fg-dim)]"
            style={{
              WebkitMaskImage: "radial-gradient(circle, #000 35%, transparent 72%)",
              maskImage: "radial-gradient(circle, #000 35%, transparent 72%)",
            }}
            initial={{ opacity: 0, scale: 0.8, rotate: -24 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 1.1, ease: EASE_OUT }}
            aria-hidden="true"
          >
            <motion.g
              animate={{ rotate: 360 }}
              transition={{ duration: 90, ease: "linear", repeat: Infinity }}
            >
              {RINGS.flatMap(({ r, n }, ri) =>
                Array.from({ length: n }, (_, i) => {
                  const a = (i / n) * Math.PI * 2 + ri * 0.35;
                  const cx = Math.round(Math.cos(a) * r * 1000) / 1000;
                  const cy = Math.round(Math.sin(a) * r * 1000) / 1000;
                  return <circle key={`${ri}-${i}`} cx={cx} cy={cy} r={0.95} fill="currentColor" />;
                }),
              )}
            </motion.g>
          </motion.svg>

          <motion.div
            initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 220, damping: 16, delay: 0.2 }}
            whileHover={{ scale: 1.06, rotate: 3 }}
            className="relative flex h-13 w-13 items-center justify-center rounded-2xl border border-[var(--border-glass)] bg-[var(--accent)] text-[var(--accent-ink)] shadow-lg"
          >
            <Sparkle size={24} weight="fill" />
          </motion.div>
        </div>

        <header className="mt-2 text-center">
          <h1 id={`${uid}-title`} className="font-display-serif text-2xl font-semibold text-[var(--fg)]">
            {title}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--fg-muted)]">{subtitle}</p>
        </header>

        <form onSubmit={handleSubmit} className="mt-6 space-y-3">
          <div className="relative flex items-center">
            <User size={17} className="pointer-events-none absolute left-3.5 text-[var(--fg-dim)]" />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Họ và tên học viên"
              aria-label="Họ và tên học viên"
              className="glass-input pl-10"
            />
          </div>

          <div className="relative flex items-center">
            <Envelope size={17} className="pointer-events-none absolute left-3.5 text-[var(--fg-dim)]" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email học tập"
              aria-label="Email học tập"
              className="glass-input pl-10"
            />
          </div>

          <div className="relative flex items-center">
            <Lock size={17} className="pointer-events-none absolute left-3.5 text-[var(--fg-dim)]" />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mật khẩu (hoặc dùng tài khoản mẫu)"
              aria-label="Mật khẩu"
              className="glass-input pr-11 pl-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="absolute right-2 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg)]"
            >
              {showPassword ? <EyeSlash size={17} /> : <Eye size={17} />}
            </button>
          </div>

          <select
            value={grade}
            onChange={(e) => setGrade(e.target.value)}
            aria-label="Khối lớp"
            className="glass-select"
          >
            <option value="Khối 10">Khối 10 (GDPT 2018)</option>
            <option value="Khối 11">Khối 11 (GDPT 2018)</option>
            <option value="Khối 12">Khối 12 (Ôn thi THPT)</option>
            <option value="THCS">THCS (Lớp 6–9)</option>
          </select>

          <button
            type="submit"
            disabled={status !== "idle"}
            className="btn-glass btn-glass-accent mt-2 w-full"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={status}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                {status === "idle" && "Đăng nhập ngay"}
                {status === "loading" && "Đang xác thực..."}
                {status === "done" && "Chào mừng trở lại"}
              </motion.span>
            </AnimatePresence>
          </button>
        </form>

        {onDemoLogin && (
          <>
            <div className="my-4 flex items-center gap-3 text-xs text-[var(--fg-dim)]">
              <span className="h-px flex-1 border-t border-dashed border-[var(--border-glass)]" />
              <span>Hoặc dùng thử ngay</span>
              <span className="h-px flex-1 border-t border-dashed border-[var(--border-glass)]" />
            </div>

            <button
              type="button"
              onClick={onDemoLogin}
              className="btn-glass w-full text-xs"
            >
              Vào bằng tài khoản Học viên Mẫu
            </button>
          </>
        )}
      </div>
    </motion.section>
  );
}

export default HaloSignIn;
