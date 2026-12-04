import { useId, useState, type FormEvent } from "react";
import { animate, AnimatePresence, motion, MotionConfig, type Variants } from "motion/react";
import "./contact-form.css";

/**
 * Contact Form — ported verbatim from PinUI `blocx/contact-form/ContactForm.tsx` (MIT).
 *
 * Architectural dashed guide rails + raised pins, word-masked title rise,
 * focus-brightened tiles with shake validation, and corner-handle CTA button
 * with bottom clip-path fill, rolling label, bouncing dots, and drawn SVG checkmark.
 */

export interface ContactFormValues {
  name: string;
  email: string;
  contact: string;
  grade: string;
  message: string;
}

export interface ContactFormProps {
  onSubmitSuccess?: (values: ContactFormValues) => void;
  title?: string;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const rise: Variants = {
  hidden: { opacity: 0, y: 20, filter: "blur(6px)" },
  show: (delay: number) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.75, ease: EASE_OUT, delay },
  }),
};

type Status = "idle" | "sending" | "sent";

export function ContactForm({
  onSubmitSuccess,
  title = "Đăng ký tư vấn lộ trình học",
}: ContactFormProps) {
  const uid = useId();
  const [values, setValues] = useState<ContactFormValues>({
    name: "",
    email: "",
    contact: "",
    grade: "Khối 10",
    message: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ContactFormValues, string>>>({});
  const [status, setStatus] = useState<Status>("idle");

  const validate = (v: ContactFormValues) => {
    const next: Partial<Record<keyof ContactFormValues, string>> = {};
    if (v.name.trim().length < 2) next.name = "Vui lòng nhập họ tên";
    if (!EMAIL_RE.test(v.email.trim())) next.email = "Email chưa đúng định dạng";
    if (v.contact.trim() && !/^[+\d][\d\s().-]{6,}$/.test(v.contact.trim())) {
      next.contact = "Số điện thoại chưa hợp lệ";
    }
    if (v.message.trim().length < 3) next.message = "Hãy chia sẻ mục tiêu học tập";
    return next;
  };

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status !== "idle") return;
    const found = validate(values);
    setErrors(found);
    const badKeys = Object.keys(found) as (keyof ContactFormValues)[];
    if (badKeys.length > 0) {
      for (const k of badKeys) {
        const tile = document.getElementById(`ts-cf-tile-${k}`);
        if (tile) {
          animate(tile, { x: [0, -8, 7, -5, 3, 0] }, { duration: 0.45, ease: "easeOut" });
        }
      }
      document.getElementById(`ts-cf-${badKeys[0]}`)?.focus();
      return;
    }

    setStatus("sending");
    await new Promise((r) => setTimeout(r, 750));
    onSubmitSuccess?.(values);
    setStatus("sent");
    setValues({ name: "", email: "", contact: "", grade: "Khối 10", message: "" });
    window.setTimeout(() => setStatus("idle"), 2800);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="cf-page">
        <section className="cf" aria-labelledby={`${uid}-title`}>
          {/* Architectural dashed guide rails */}
          <motion.span
            className="cf__rail cf__rail--h"
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, ease: EASE_OUT }}
          />
          <motion.span
            className="cf__rail cf__rail--l"
            aria-hidden="true"
            initial={{ scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, ease: EASE_OUT, delay: 0.08 }}
          />
          <motion.span
            className="cf__rail cf__rail--r"
            aria-hidden="true"
            initial={{ scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.1, ease: EASE_OUT, delay: 0.08 }}
          />

          {/* Raised guide pins */}
          {(["l", "r"] as const).map((side, i) => (
            <motion.span
              key={side}
              className={`cf__pin cf__pin--${side}`}
              aria-hidden="true"
              initial={{ scale: 0, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.45 + i * 0.08 }}
            />
          ))}

          <div className="cf__stage">
            <p className="cf__kicker">Liên hệ trực tiếp</p>

            <h2 id={`${uid}-title`} className="cf__title" aria-label={title}>
              {title.split(" ").map((word, i) => (
                <span key={`${word}-${i}`} className="cf__word-mask" aria-hidden="true">
                  <motion.span
                    className="cf__word"
                    initial={{ y: "105%", filter: "blur(6px)" }}
                    whileInView={{ y: 0, filter: "blur(0px)" }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.75, ease: EASE_OUT, delay: 0.1 + i * 0.055 }}
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </h2>

            <form className="cf__form" onSubmit={handleSubmit} noValidate aria-describedby={`${uid}-status`}>
              <motion.div
                id="ts-cf-tile-name"
                className={`cf__tile${errors.name ? " is-invalid" : ""}`}
                variants={rise}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true }}
                custom={0.2}
              >
                <div className="cf__tile-top">
                  <label className="cf__label" htmlFor="ts-cf-name">
                    Họ và tên
                  </label>
                  <AnimatePresence>
                    {errors.name && (
                      <motion.span
                        className="cf__error"
                        initial={{ opacity: 0, x: 8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 8 }}
                        transition={{ duration: 0.25, ease: EASE_OUT }}
                      >
                        {errors.name}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
                <input
                  id="ts-cf-name"
                  type="text"
                  value={values.name}
                  onChange={(e) => {
                    setValues((p) => ({ ...p, name: e.target.value }));
                    if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                  }}
                  placeholder="Nguyễn Minh Anh"
                  className="cf__input"
                />
              </motion.div>

              <motion.div
                id="ts-cf-tile-email"
                className={`cf__tile${errors.email ? " is-invalid" : ""}`}
                variants={rise}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true }}
                custom={0.27}
              >
                <div className="cf__tile-top">
                  <label className="cf__label" htmlFor="ts-cf-email">
                    Email liên hệ
                  </label>
                  <AnimatePresence>
                    {errors.email && (
                      <motion.span
                        className="cf__error"
                        initial={{ opacity: 0, x: 8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 8 }}
                        transition={{ duration: 0.25, ease: EASE_OUT }}
                      >
                        {errors.email}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
                <input
                  id="ts-cf-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={values.email}
                  onChange={(e) => {
                    setValues((p) => ({ ...p, email: e.target.value }));
                    if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                  }}
                  placeholder="ban@example.com"
                  className="cf__input"
                />
              </motion.div>

              <motion.div
                id="ts-cf-tile-contact"
                className={`cf__tile${errors.contact ? " is-invalid" : ""}`}
                variants={rise}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true }}
                custom={0.34}
              >
                <div className="cf__tile-top">
                  <label className="cf__label" htmlFor="ts-cf-contact">
                    Số điện thoại / Zalo
                  </label>
                  <AnimatePresence>
                    {errors.contact && (
                      <motion.span
                        className="cf__error"
                        initial={{ opacity: 0, x: 8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 8 }}
                        transition={{ duration: 0.25, ease: EASE_OUT }}
                      >
                        {errors.contact}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
                <input
                  id="ts-cf-contact"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={values.contact}
                  onChange={(e) => {
                    setValues((p) => ({ ...p, contact: e.target.value }));
                    if (errors.contact) setErrors((p) => ({ ...p, contact: undefined }));
                  }}
                  placeholder="09xx xxx xxx"
                  className="cf__input"
                />
              </motion.div>

              <motion.div
                id="ts-cf-tile-grade"
                className="cf__tile"
                variants={rise}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true }}
                custom={0.41}
              >
                <div className="cf__tile-top">
                  <label className="cf__label" htmlFor="ts-cf-grade">
                    Cấp học hiện tại
                  </label>
                </div>
                <select
                  id="ts-cf-grade"
                  value={values.grade}
                  onChange={(e) => setValues((p) => ({ ...p, grade: e.target.value }))}
                  className="cf__select"
                >
                  <option value="Tiểu học">Tiểu học (Lớp 1–5)</option>
                  <option value="THCS">THCS (Lớp 6–9)</option>
                  <option value="Khối 10">THPT — Lớp 10</option>
                  <option value="Khối 11">THPT — Lớp 11</option>
                  <option value="Khối 12">THPT — Lớp 12</option>
                </select>
              </motion.div>

              <motion.div
                id="ts-cf-tile-message"
                className={`cf__tile cf__span-2${errors.message ? " is-invalid" : ""}`}
                variants={rise}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true }}
                custom={0.48}
              >
                <div className="cf__tile-top">
                  <label className="cf__label" htmlFor="ts-cf-message">
                    Mục tiêu &amp; nội dung cần hỗ trợ
                  </label>
                  <AnimatePresence>
                    {errors.message && (
                      <motion.span
                        className="cf__error"
                        initial={{ opacity: 0, x: 8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 8 }}
                        transition={{ duration: 0.25, ease: EASE_OUT }}
                      >
                        {errors.message}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>
                <textarea
                  id="ts-cf-message"
                  rows={3}
                  value={values.message}
                  onChange={(e) => {
                    setValues((p) => ({ ...p, message: e.target.value }));
                    if (errors.message) setErrors((p) => ({ ...p, message: undefined }));
                  }}
                  placeholder="Ví dụ: Em muốn luyện Python 10 và ôn thi Vật lí 11 đạt 8.5+"
                  className="cf__textarea"
                />
              </motion.div>

              <div className="cf__span-2">
                <motion.button
                  type="submit"
                  className={`cf__submit is-${status}`}
                  variants={rise}
                  initial="hidden"
                  whileInView="show"
                  viewport={{ once: true }}
                  custom={0.55}
                  whileTap={status === "idle" ? { scale: 0.985 } : undefined}
                  aria-disabled={status !== "idle"}
                  aria-busy={status === "sending"}
                >
                  <span className="cf__fill" aria-hidden="true" />
                  <span className="cf__corner cf__corner--tl" aria-hidden="true" />
                  <span className="cf__corner cf__corner--tr" aria-hidden="true" />
                  <span className="cf__corner cf__corner--bl" aria-hidden="true" />
                  <span className="cf__corner cf__corner--br" aria-hidden="true" />

                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={status}
                      className="cf__submit-face"
                      initial={{ opacity: 0, y: "70%", filter: "blur(6px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, y: "-70%", filter: "blur(6px)" }}
                      transition={{ duration: 0.4, ease: EASE_OUT }}
                    >
                      {status === "idle" && (
                        <span className="cf__roll">
                          <span className="cf__roll-line">Gửi thông tin tư vấn</span>
                          <span className="cf__roll-line" aria-hidden="true">
                            Gửi thông tin tư vấn
                            <svg className="cf__arrow" viewBox="0 0 24 24" aria-hidden="true">
                              <path
                                d="M5 12h14m-6-6 6 6-6 6"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </span>
                        </span>
                      )}
                      {status === "sending" && (
                        <span className="cf__sending">
                          Đang gửi yêu cầu
                          <span className="cf__dots" aria-hidden="true">
                            {[0, 1, 2].map((d) => (
                              <motion.span
                                key={d}
                                animate={{ y: [0, -5, 0], opacity: [0.4, 1, 0.4] }}
                                transition={{ duration: 0.8, repeat: Infinity, ease: "easeInOut", delay: d * 0.14 }}
                              />
                            ))}
                          </span>
                        </span>
                      )}
                      {status === "sent" && (
                        <span className="cf__sent">
                          <svg className="cf__check" viewBox="0 0 24 24" aria-hidden="true">
                            <motion.path
                              d="m5 12.5 4.5 4.5L19 7.5"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              initial={{ pathLength: 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.12 }}
                            />
                          </svg>
                          Đã ghi nhận — Cảm ơn bạn
                        </span>
                      )}
                    </motion.span>
                  </AnimatePresence>
                </motion.button>
                <p id={`${uid}-status`} className="cf__sr" role="status" aria-live="polite">
                  {status === "sending"
                    ? "Đang gửi yêu cầu tư vấn…"
                    : status === "sent"
                      ? "Đã ghi nhận thông tin tư vấn. Cảm ơn bạn!"
                      : ""}
                </p>
              </div>
            </form>
          </div>
        </section>
      </div>
    </MotionConfig>
  );
}

export default ContactForm;
