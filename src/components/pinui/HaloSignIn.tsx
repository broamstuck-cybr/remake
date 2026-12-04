import { useId, useState, type FormEvent, type SVGProps } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, MotionConfig, type Transition, type Variants } from "motion/react";
import "./halo-sign-in.css";

/**
 * Halo Sign In — ported verbatim from PinUI `blocx/halo-sign-in/HaloSignIn.tsx` (MIT).
 *
 * Double-bezel tray + card, rotating 3-ring halo dot field, SVG path-drawn emblem,
 * focus-brightened wells, animated password visibility toggle, and status morph button.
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
const SPRING: Transition = { type: "spring", stiffness: 260, damping: 26, mass: 0.9 };

const stagger = (delayChildren: number, staggerChildren: number): Variants => ({
  hidden: {},
  show: { transition: { delayChildren, staggerChildren } },
});

const item: Variants = {
  hidden: { opacity: 0, y: 14, filter: "blur(6px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.65, ease: EASE_OUT } },
};

type Status = "idle" | "loading" | "done";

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
  const [status, setStatus] = useState<Status>("idle");

  const uid = useId();

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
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
        await new Promise((r) => setTimeout(r, 700));
      }
      setStatus("done");
      window.setTimeout(() => setStatus("idle"), 1500);
    } catch {
      setStatus("idle");
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="hsi">
        <motion.section
          aria-labelledby={`${uid}-title`}
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.85, ease: EASE_OUT }}
          className="hsi__tray"
        >
          <motion.div variants={stagger(0.2, 0.055)} initial="hidden" animate="show" className="hsi__card">
            <Halo />

            <motion.header variants={item} className="hsi__head">
              <h1 id={`${uid}-title`} className="hsi__title">
                {title}
              </h1>
              <p className="hsi__lede">{subtitle}</p>
            </motion.header>

            <form onSubmit={handleSubmit} className="hsi__form">
              <motion.div variants={item} className="hsi__field">
                <label htmlFor={`${uid}-name`} className="hsi__sr">
                  Họ và tên học viên
                </label>
                <span className="hsi__field-icon">
                  <UserIcon />
                </span>
                <input
                  id={`${uid}-name`}
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Họ và tên học viên"
                  className="hsi__input"
                />
              </motion.div>

              <motion.div variants={item} className="hsi__field">
                <label htmlFor={`${uid}-email`} className="hsi__sr">
                  Email học tập
                </label>
                <span className="hsi__field-icon">
                  <MailIcon />
                </span>
                <input
                  id={`${uid}-email`}
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email học tập"
                  className="hsi__input"
                />
              </motion.div>

              <motion.div variants={item} className="hsi__field">
                <label htmlFor={`${uid}-password`} className="hsi__sr">
                  Mật khẩu
                </label>
                <span className="hsi__field-icon">
                  <LockIcon />
                </span>
                <input
                  id={`${uid}-password`}
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mật khẩu (hoặc dùng tài khoản mẫu)"
                  className="hsi__input"
                />
                <span className="hsi__trailing">
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    aria-pressed={showPassword}
                    className="hsi__peek"
                  >
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={showPassword ? "off" : "on"}
                        initial={{ opacity: 0, scale: 0.6, rotate: -20 }}
                        animate={{ opacity: 1, scale: 1, rotate: 0 }}
                        exit={{ opacity: 0, scale: 0.6, rotate: 20 }}
                        transition={{ duration: 0.2 }}
                        className="hsi__peek-icon"
                      >
                        {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                      </motion.span>
                    </AnimatePresence>
                  </button>
                </span>
              </motion.div>

              <motion.div variants={item} className="hsi__field">
                <label htmlFor={`${uid}-grade`} className="hsi__sr">
                  Khối lớp
                </label>
                <span className="hsi__field-icon">
                  <GradeIcon />
                </span>
                <select
                  id={`${uid}-grade`}
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="hsi__select"
                >
                  <option value="Khối 10">Khối 10 (GDPT 2018)</option>
                  <option value="Khối 11">Khối 11 (GDPT 2018)</option>
                  <option value="Khối 12">Khối 12 (Ôn thi THPT)</option>
                  <option value="THCS">THCS (Lớp 6–9)</option>
                </select>
              </motion.div>

              <motion.div variants={item} className="hsi__submit-row">
                <motion.button
                  type="submit"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.985, y: 0 }}
                  transition={SPRING}
                  disabled={status !== "idle"}
                  aria-live="polite"
                  className="hsi__submit"
                >
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={status}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ duration: 0.25, ease: EASE_OUT }}
                      className="hsi__submit-label"
                    >
                      {status === "idle" && "Đăng nhập ngay"}
                      {status === "loading" && (
                        <>
                          <Spinner /> Đang xác thực…
                        </>
                      )}
                      {status === "done" && "Chào mừng trở lại"}
                    </motion.span>
                  </AnimatePresence>
                </motion.button>
              </motion.div>
            </form>

            {onDemoLogin && (
              <>
                <motion.div variants={item} className="hsi__or">
                  <span className="hsi__rule" aria-hidden="true" />
                  <span>Hoặc dùng thử ngay</span>
                  <span className="hsi__rule" aria-hidden="true" />
                </motion.div>

                <motion.div variants={item}>
                  <motion.button
                    type="button"
                    onClick={onDemoLogin}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98, y: 0 }}
                    transition={SPRING}
                    className="hsi__demo"
                  >
                    Vào bằng tài khoản Học viên Mẫu
                  </motion.button>
                </motion.div>
              </>
            )}
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.75, duration: 0.55 }}
            className="hsi__foot"
          >
            Cần tư vấn lộ trình học?{" "}
            <Link to="/dang-ky" className="hsi__link">
              Đăng ký ngay
            </Link>
          </motion.p>
        </motion.section>
      </div>
    </MotionConfig>
  );
}

/* the app mark in a slowly turning field of dots that fades at the edges */
function Halo() {
  const rings = [
    { r: 34, n: 18 },
    { r: 44, n: 24 },
    { r: 54, n: 30 },
  ];
  return (
    <div className="hsi__halo">
      <motion.svg
        viewBox="-60 -60 120 120"
        className="hsi__dots"
        initial={{ opacity: 0, scale: 0.8, rotate: -30 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ duration: 1.4, ease: EASE_OUT, delay: 0.15 }}
        aria-hidden="true"
      >
        <motion.g animate={{ rotate: 360 }} transition={{ duration: 90, ease: "linear", repeat: Infinity }}>
          {rings.flatMap(({ r, n }, ri) =>
            Array.from({ length: n }, (_, i) => {
              const a = (i / n) * Math.PI * 2 + ri * 0.35;
              const cx = Math.round(Math.cos(a) * r * 1000) / 1000;
              const cy = Math.round(Math.sin(a) * r * 1000) / 1000;
              return <circle key={`${ri}-${i}`} cx={cx} cy={cy} r={0.9} fill="currentColor" />;
            }),
          )}
        </motion.g>
      </motion.svg>

      <motion.div
        initial={{ opacity: 0, scale: 0.4, rotate: -12 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 220, damping: 16, delay: 0.25 }}
        whileHover={{ scale: 1.06, rotate: 4 }}
        className="hsi__mark"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <motion.path
            d="M4.5 10.4 12 4.5l7.5 5.9V18a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 18v-7.6Z"
            fill="none"
            stroke="#fff"
            strokeWidth="2"
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.9, ease: EASE_OUT, delay: 0.5 }}
          />
          <motion.g
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.9 }}
            style={{ transformOrigin: "12px 14px" }}
          >
            <circle cx="12" cy="12.8" r="1.7" fill="#fff" />
            <path d="M11.2 13.6h1.6l.4 3h-2.4l.4-3Z" fill="#fff" />
          </motion.g>
        </svg>
      </motion.div>
    </div>
  );
}

/* ---------------------------------------------------------------- icons */

type P = SVGProps<SVGSVGElement>;

const UserIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm-7.5 8a7.5 7.5 0 0 1 15 0 .75.75 0 0 1-.75.75h-13.5A.75.75 0 0 1 4.5 20Z" />
  </svg>
);

const GradeIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M12 3 1 9l11 6 9-4.91V17h2V9L12 3Zm-6 9.9v4.1l6 3.27 6-3.27v-4.1l-6 3.27-6-3.27Z" />
  </svg>
);

const MailIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M3.5 5.5h17a1.5 1.5 0 0 1 1.5 1.5v.36l-10 5.7-10-5.7V7a1.5 1.5 0 0 1 1.5-1.5Z" />
    <path d="M2 9.08V17a1.5 1.5 0 0 0 1.5 1.5h17A1.5 1.5 0 0 0 22 17V9.08l-9.5 5.42a1 1 0 0 1-1 0L2 9.08Z" />
  </svg>
);

const LockIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path
      fillRule="evenodd"
      d="M7 9V7.5a5 5 0 0 1 10 0V9h.5A2.5 2.5 0 0 1 20 11.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 19.5v-8A2.5 2.5 0 0 1 6.5 9H7Zm2 0h6V7.5a3 3 0 1 0-6 0V9Zm3 4a1.5 1.5 0 0 0-1 2.62V17a1 1 0 1 0 2 0v-1.38A1.5 1.5 0 0 0 12 13Z"
    />
  </svg>
);

const EyeIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path
      fillRule="evenodd"
      d="M12 5c4.6 0 8.3 3.1 9.8 6.4a1.4 1.4 0 0 1 0 1.2C20.3 15.9 16.6 19 12 19s-8.3-3.1-9.8-6.4a1.4 1.4 0 0 1 0-1.2C3.7 8.1 7.4 5 12 5Zm0 3.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"
    />
  </svg>
);

const EyeOffIcon = (p: P) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}>
    <path d="M3.3 2.3a1 1 0 0 0-1.4 1.4l2.4 2.4A11.6 11.6 0 0 0 2.2 11.4a1.4 1.4 0 0 0 0 1.2C3.7 15.9 7.4 19 12 19c1.7 0 3.3-.4 4.7-1.2l3 3a1 1 0 0 0 1.4-1.4l-17.8-17.1ZM12 8.5c.2 0 .5 0 .7.1L8.6 4.5A10.9 10.9 0 0 1 12 5c4.6 0 8.3 3.1 9.8 6.4a1.4 1.4 0 0 1 0 1.2 11.7 11.7 0 0 1-2.4 3.4L15.4 12A3.5 3.5 0 0 0 12 8.5Zm-3.4 3.1 3.8 3.8a3.5 3.5 0 0 1-3.8-3.8Z" />
  </svg>
);

const Spinner = (p: P) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="hsi__spinner" {...p}>
    <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
    <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

export default HaloSignIn;
