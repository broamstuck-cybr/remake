import { useState, type FormEvent } from "react";
import { ArrowRight, Check } from "@phosphor-icons/react";
import { animate, AnimatePresence, motion } from "motion/react";

/**
 * Ported & adapted from PinUI `contact-form/ContactForm.tsx` (MIT):
 * Architectural dashed guide rails + corner-handle CTA button + shake validation + animated check.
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

export function ContactForm({
  onSubmitSuccess,
  title = "Đăng ký tư vấn lộ trình học",
}: ContactFormProps) {
  const [values, setValues] = useState<ContactFormValues>({
    name: "",
    email: "",
    contact: "",
    grade: "Khối 10",
    message: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ContactFormValues, string>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");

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

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status !== "idle") return;
    const found = validate(values);
    setErrors(found);
    const badKeys = Object.keys(found) as (keyof ContactFormValues)[];
    if (badKeys.length > 0) {
      for (const k of badKeys) {
        const tile = document.getElementById(`ts-cf-tile-${k}`);
        if (tile) {
          animate(tile, { x: [0, -8, 7, -5, 3, 0] }, { duration: 0.42, ease: "easeOut" });
        }
      }
      document.getElementById(`ts-cf-${badKeys[0]}`)?.focus();
      return;
    }

    setStatus("sending");
    await new Promise((r) => setTimeout(r, 700));
    onSubmitSuccess?.(values);
    setStatus("sent");
    setValues({ name: "", email: "", contact: "", grade: "Khối 10", message: "" });
    window.setTimeout(() => setStatus("idle"), 2800);
  };

  return (
    <section aria-label={title} className="relative mx-auto w-full max-w-4xl py-4">
      <div className="glass-tray relative">
        {/* Architectural guide pins */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-3 h-2.5 w-2.5 rounded-full border border-[var(--border-glass)] bg-[var(--accent)]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 h-2.5 w-2.5 rounded-full border border-[var(--border-glass)] bg-[var(--accent)]"
        />

        <div className="glass-core liquid-glass p-6 md:p-8">
          <div className="border-b border-dashed border-[var(--border-glass)] pb-4">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
              Liên hệ trực tiếp
            </span>
            <h2 className="font-display-serif mt-1.5 text-2xl font-semibold text-[var(--fg)] md:text-3xl">
              {title}
            </h2>
          </div>

          <form onSubmit={handleSubmit} noValidate className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div id="ts-cf-tile-name" className="space-y-1.5">
              <label htmlFor="ts-cf-name" className="block text-xs font-semibold text-[var(--fg-muted)]">
                Họ và tên
              </label>
              <input
                id="ts-cf-name"
                type="text"
                value={values.name}
                onChange={(e) => {
                  setValues((p) => ({ ...p, name: e.target.value }));
                  if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                }}
                placeholder="Nguyễn Minh Anh"
                className={`glass-input ${errors.name ? "!border-[var(--danger)]" : ""}`}
              />
              {errors.name && <p className="text-xs text-[var(--danger)]">{errors.name}</p>}
            </div>

            <div id="ts-cf-tile-email" className="space-y-1.5">
              <label htmlFor="ts-cf-email" className="block text-xs font-semibold text-[var(--fg-muted)]">
                Email liên hệ
              </label>
              <input
                id="ts-cf-email"
                type="email"
                value={values.email}
                onChange={(e) => {
                  setValues((p) => ({ ...p, email: e.target.value }));
                  if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
                }}
                placeholder="ban@example.com"
                className={`glass-input ${errors.email ? "!border-[var(--danger)]" : ""}`}
              />
              {errors.email && <p className="text-xs text-[var(--danger)]">{errors.email}</p>}
            </div>

            <div id="ts-cf-tile-contact" className="space-y-1.5">
              <label htmlFor="ts-cf-contact" className="block text-xs font-semibold text-[var(--fg-muted)]">
                Số điện thoại / Zalo
              </label>
              <input
                id="ts-cf-contact"
                type="tel"
                value={values.contact}
                onChange={(e) => {
                  setValues((p) => ({ ...p, contact: e.target.value }));
                  if (errors.contact) setErrors((p) => ({ ...p, contact: undefined }));
                }}
                placeholder="09xx xxx xxx"
                className={`glass-input ${errors.contact ? "!border-[var(--danger)]" : ""}`}
              />
              {errors.contact && <p className="text-xs text-[var(--danger)]">{errors.contact}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ts-cf-grade" className="block text-xs font-semibold text-[var(--fg-muted)]">
                Cấp học hiện tại
              </label>
              <select
                id="ts-cf-grade"
                value={values.grade}
                onChange={(e) => setValues((p) => ({ ...p, grade: e.target.value }))}
                className="glass-select"
              >
                <option value="Tiểu học">Tiểu học (Lớp 1–5)</option>
                <option value="THCS">THCS (Lớp 6–9)</option>
                <option value="Khối 10">THPT — Lớp 10</option>
                <option value="Khối 11">THPT — Lớp 11</option>
                <option value="Khối 12">THPT — Lớp 12</option>
              </select>
            </div>

            <div id="ts-cf-tile-message" className="space-y-1.5 sm:col-span-2">
              <label htmlFor="ts-cf-message" className="block text-xs font-semibold text-[var(--fg-muted)]">
                Mục tiêu & nội dung cần hỗ trợ
              </label>
              <textarea
                id="ts-cf-message"
                rows={3}
                value={values.message}
                onChange={(e) => {
                  setValues((p) => ({ ...p, message: e.target.value }));
                  if (errors.message) setErrors((p) => ({ ...p, message: undefined }));
                }}
                placeholder="Ví dụ: Em muốn luyện Python 10 và ôn thi Vật lí 11 đạt 8.5+"
                className={`glass-textarea resize-none ${errors.message ? "!border-[var(--danger)]" : ""}`}
              />
              {errors.message && <p className="text-xs text-[var(--danger)]">{errors.message}</p>}
            </div>

            <div className="sm:col-span-2 pt-2">
              <motion.button
                type="submit"
                whileTap={status === "idle" ? { scale: 0.985 } : undefined}
                disabled={status !== "idle"}
                className="group relative flex h-14 w-full items-center justify-center rounded-2xl border border-[var(--border-glass)] bg-[var(--accent)] text-sm font-bold text-[var(--accent-ink)] shadow-lg transition-all"
              >
                {/* Corner selection handles that spread on hover (PinUI ContactForm signature) */}
                <span aria-hidden="true" className="pointer-events-none absolute -top-1 -left-1 h-2.5 w-2.5 border border-[var(--fg)] bg-[var(--bg)] transition-transform duration-300 group-hover:-translate-x-1 group-hover:-translate-y-1" />
                <span aria-hidden="true" className="pointer-events-none absolute -top-1 -right-1 h-2.5 w-2.5 border border-[var(--fg)] bg-[var(--bg)] transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1" />
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-1 -left-1 h-2.5 w-2.5 border border-[var(--fg)] bg-[var(--bg)] transition-transform duration-300 group-hover:-translate-x-1 group-hover:translate-y-1" />
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-1 -right-1 h-2.5 w-2.5 border border-[var(--fg)] bg-[var(--bg)] transition-transform duration-300 group-hover:translate-x-1 group-hover:translate-y-1" />

                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={status}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25, ease: EASE_OUT }}
                    className="inline-flex items-center gap-2"
                  >
                    {status === "idle" && (
                      <>
                        <span>Gửi thông tin tư vấn</span>
                        <ArrowRight size={16} weight="bold" className="transition-transform group-hover:translate-x-1" />
                      </>
                    )}
                    {status === "sending" && <span>Đang gửi yêu cầu...</span>}
                    {status === "sent" && (
                      <>
                        <Check size={18} weight="bold" />
                        <span>Đã ghi nhận — Cảm ơn bạn</span>
                      </>
                    )}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

export default ContactForm;
