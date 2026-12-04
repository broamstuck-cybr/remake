import { Link } from "react-router-dom";
import { Envelope, FacebookLogo, Globe, YoutubeLogo } from "@phosphor-icons/react";
import { motion } from "motion/react";

/**
 * Ported & adapted from PinUI `caremetric-footer/CaremetricFooter.tsx` (MIT):
 * Rounded liquid-glass panel with 3 navigation columns, icon-only contact actions,
 * and subtle architectural watermark bleeding softly along the bottom edge.
 */
export interface FooterColumn {
  title: string;
  links: { label: string; to: string }[];
}

export interface CaremetricFooterProps {
  columns?: FooterColumn[];
}

const DEFAULT_COLUMNS: FooterColumn[] = [
  {
    title: "Học tập & Thực hành",
    links: [
      { label: "Python Lớp 10", to: "/khoa-hoc/python" },
      { label: "Phòng Mô Phỏng 3D", to: "/phong-mo-phong" },
      { label: "Phòng Lab Code", to: "/phong-lab" },
      { label: "Kho Tài Liệu THPT", to: "/kho-tai-lieu" },
    ],
  },
  {
    title: "Luyện thi & Đấu trường",
    links: [
      { label: "Lộ trình Luyện thi", to: "/luyen-thi" },
      { label: "Phòng Thi Trắc Nghiệm", to: "/phong-thi" },
      { label: "Đấu Trường Vật Lí", to: "/dau-truong-vat-ly" },
      { label: "Nữ Hoàng Toán Học", to: "/nu-hoang-toan-hoc" },
    ],
  },
  {
    title: "Hệ sinh thái",
    links: [
      { label: "Vật lí & Đời sống", to: "/vat-ly-doi-song" },
      { label: "Hướng nghiệp EduFit", to: "/edufit" },
      { label: "Tác giả & Phương pháp", to: "/tac-gia" },
      { label: "Cổng Học viên", to: "/hoc-vien" },
    ],
  },
];

export function CaremetricFooter({ columns = DEFAULT_COLUMNS }: CaremetricFooterProps) {
  return (
    <footer aria-label="Thông tin TeenSchools" className="relative mx-auto mt-16 w-full max-w-7xl px-3 pb-6 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="liquid-glass relative overflow-hidden rounded-[2rem] p-7 md:p-12"
      >
        <div className="relative z-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Brand + Icon-only Contact Actions */}
          <div className="flex flex-col justify-between lg:col-span-4">
            <div>
              <Link to="/" className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-[var(--fg)]">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent)] font-mono text-xs font-bold text-[var(--accent-ink)]">
                  TS
                </span>
                <span>TeenSchools</span>
              </Link>
              <p className="mt-3 max-w-[34ch] text-xs leading-relaxed text-[var(--fg-muted)]">
                Nền tảng học Toán, Vật lí, Tin học Python & hướng nghiệp AI dành cho học sinh Việt Nam.
              </p>
            </div>

            <div className="mt-6 flex items-center gap-2.5">
              <a
                href="mailto:teenschools.vn@gmail.com"
                aria-label="Gửi email tới TeenSchools"
                title="Email"
                className="btn-icon-only !h-10 !w-10 !min-h-[40px] !min-w-[40px]"
              >
                <Envelope size={17} />
              </a>
              <a
                href="https://www.youtube.com/@TeenSchools"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Kênh YouTube TeenSchools"
                title="YouTube"
                className="btn-icon-only !h-10 !w-10 !min-h-[40px] !min-w-[40px]"
              >
                <YoutubeLogo size={17} />
              </a>
              <a
                href="https://www.facebook.com/teenschools"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Trang Facebook TeenSchools"
                title="Facebook"
                className="btn-icon-only !h-10 !w-10 !min-h-[40px] !min-w-[40px]"
              >
                <FacebookLogo size={17} />
              </a>
              <Link
                to="/tac-gia"
                aria-label="Thông tin tác giả"
                title="Tác giả"
                className="btn-icon-only !h-10 !w-10 !min-h-[40px] !min-w-[40px]"
              >
                <Globe size={17} />
              </Link>
            </div>
          </div>

          {/* 3 Columns */}
          <nav aria-label="Liên kết chân trang" className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
            {columns.map((col) => (
              <div key={col.title}>
                <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--fg-dim)]">
                  {col.title}
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((item) => (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        className="relative inline-block text-sm font-medium text-[var(--fg-muted)] transition-colors hover:text-[var(--accent)]"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="relative z-10 mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-5 text-xs text-[var(--fg-dim)]">
          <span>© 2026 TeenSchools — TS. Hoàng Thế Khải</span>
          <span className="font-mono">GDPT 2018 · TT 74/2026</span>
        </div>

        {/* Giant watermark bleeding off bottom edge */}
        <div
          aria-hidden="true"
          className="pointer-events-none mt-4 -mb-10 select-none text-center font-display-serif text-[clamp(3.2rem,11vw,8.5rem)] leading-none font-bold tracking-tight text-[var(--fg)] opacity-[0.04]"
        >
          TEENSCHOOLS
        </div>
      </motion.div>
    </footer>
  );
}

export default CaremetricFooter;
