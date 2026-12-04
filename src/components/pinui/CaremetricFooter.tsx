import { Link } from "react-router-dom";
import { Envelope, FacebookLogo, Globe, YoutubeLogo } from "@phosphor-icons/react";
import { motion, type Variants } from "motion/react";
import "./caremetric-footer.css";

/**
 * CareMetric Footer — ported verbatim from PinUI `blocx/caremetric-footer/CaremetricFooter.tsx` (MIT).
 *
 * Rounded panel rising into place with soft hue wash, staggered columns with
 * left-to-right animated underline links, icon-only contact actions, and
 * architectural organic blobs + giant wordmark bleeding off the bottom edge.
 */

export interface FooterColumn {
  title: string;
  links: { label: string; to: string }[];
}

export interface CaremetricFooterProps {
  columns?: FooterColumn[];
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;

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

/* Organic CareMetric icon blobs from caremetric-mark.ts */
const ICON_PATHS = [
  "M269.319 155.359C264.303 160.421 260.461 166.53 258.068 173.25C255.676 179.971 254.79 187.139 255.474 194.243L255.236 194.003C255.94 202.365 254.816 210.779 251.943 218.66C249.069 226.541 244.516 233.697 238.6 239.631C232.684 245.564 225.549 250.131 217.692 253.013C209.835 255.895 201.445 257.022 193.109 256.317L193.348 256.556C183.376 255.625 173.36 257.801 164.667 262.788C155.973 267.776 149.025 275.331 144.769 284.424C140.514 293.517 139.158 303.705 140.887 313.599C142.616 323.494 147.345 332.612 154.43 339.712C161.514 346.812 170.61 351.547 180.476 353.272C190.343 354.997 200.499 353.628 209.561 349.351C218.623 345.074 226.149 338.099 231.114 329.375C236.078 320.651 238.24 310.603 237.302 300.603L237.553 300.841C236.85 292.48 237.974 284.065 240.847 276.184C243.721 268.304 248.274 261.147 254.19 255.214C260.106 249.28 267.241 244.714 275.098 241.832C282.955 238.95 291.344 237.822 299.681 238.528L299.429 238.289C307.575 239.024 315.774 237.684 323.266 234.395C330.758 231.105 337.301 225.972 342.289 219.47C347.276 212.969 350.546 205.31 351.797 197.203C353.048 189.097 352.237 180.805 349.442 173.095C346.647 165.387 341.956 158.51 335.806 153.103C329.656 147.697 322.243 143.934 314.257 142.166C306.271 140.397 297.968 140.679 290.12 142.985C282.272 145.292 275.13 149.548 269.358 155.359H269.319Z",
  "M171.685 225.245L171.434 225.006C178.519 225.723 185.674 224.85 192.382 222.453C199.09 220.055 205.183 216.193 210.22 211.144C215.258 206.095 219.114 199.987 221.509 193.261C223.904 186.535 224.779 179.358 224.071 172.251L224.322 172.49C223.618 164.129 224.743 155.714 227.616 147.833C230.489 139.953 235.042 132.796 240.958 126.862C246.873 120.929 254.009 116.362 261.866 113.48C269.724 110.598 278.113 109.471 286.449 110.177L286.197 109.938C296.17 110.877 306.189 108.708 314.887 103.726C323.586 98.7449 330.54 91.1933 334.802 82.1012C339.065 73.0098 340.426 62.8206 338.702 52.9239C336.979 43.0272 332.253 33.9048 325.171 26.8008C318.088 19.6968 308.993 14.9572 299.126 13.2284C289.259 11.4996 279.1 12.8657 270.036 17.1406C260.971 21.4154 253.442 28.3908 248.475 37.1152C243.508 45.8397 241.346 55.8885 242.282 65.891L242.044 65.6388C242.75 74.001 241.628 82.4163 238.755 90.2977C235.883 98.1799 231.33 105.338 225.413 111.271C219.497 117.205 212.361 121.773 204.503 124.653C196.645 127.534 188.254 128.66 179.918 127.952L180.156 128.204C173.071 127.488 165.915 128.36 159.207 130.758C152.499 133.155 146.406 137.018 141.369 142.067C136.332 147.115 132.475 153.223 130.08 159.95C127.685 166.676 126.81 173.852 127.519 180.959L127.28 180.721C127.982 189.081 126.856 197.495 123.981 205.375C121.108 213.254 116.554 220.41 110.639 226.343C104.724 232.276 97.5892 236.843 89.7334 239.725C81.8777 242.608 73.4889 243.738 65.1533 243.034L65.3915 243.273C55.4189 242.334 45.4001 244.503 36.7017 249.484C28.0034 254.466 21.0489 262.017 16.7869 271.11C12.5249 280.201 11.1627 290.39 12.8863 300.287C14.61 310.183 19.3355 319.306 26.4182 326.41C33.5009 333.514 42.5961 338.253 52.4632 339.982C62.3303 341.711 72.4887 340.345 81.5537 336.07C90.6179 331.795 98.1468 324.82 103.113 316.095C108.081 307.371 110.243 297.323 109.307 287.32L109.558 287.559C108.854 279.197 109.978 270.782 112.852 262.902C115.725 255.022 120.278 247.865 126.194 241.931C132.11 235.998 139.245 231.431 147.102 228.549C154.959 225.667 163.348 224.539 171.685 225.245Z",
  "M82.9842 198.608C88.0009 193.548 91.8416 187.439 94.2325 180.718C96.6233 173.996 97.5056 166.828 96.8153 159.726L97.0673 159.965C96.3628 151.601 97.4873 143.184 100.362 135.301C103.237 127.418 107.793 120.26 113.711 114.326C119.63 108.393 126.769 103.826 134.629 100.946C142.489 98.0658 150.882 96.9415 159.22 97.6509L158.969 97.4123C168.938 98.349 178.952 96.179 187.647 91.1975C196.341 86.216 203.292 78.6666 207.552 69.5774C211.811 60.4886 213.172 50.3032 211.448 40.4102C209.725 30.5173 205.001 21.3983 197.921 14.2969C190.841 7.19555 181.749 2.45738 171.885 0.728646C162.022 -1.00009 151.867 0.364737 142.806 4.63698C133.744 8.90919 126.217 15.8809 121.25 24.6013C116.284 33.3217 114.12 43.3664 115.054 53.3655L114.816 53.1266C115.519 61.4879 114.395 69.9025 111.522 77.783C108.649 85.6638 104.095 92.8209 98.1798 98.754C92.2638 104.688 85.1287 109.254 77.2715 112.137C69.4145 115.018 61.0251 116.146 52.6888 115.44L52.927 115.679C44.7815 114.946 36.5835 116.288 29.0925 119.579C21.6015 122.87 15.06 128.004 10.0741 134.507C5.08815 141.008 1.81918 148.667 0.570082 156.774C-0.679013 164.88 0.132172 173.172 2.92847 180.88C5.72478 188.588 10.4157 195.464 16.5666 200.87C22.7175 206.276 30.1293 210.037 38.1152 211.805C46.1012 213.572 54.4028 213.29 62.2509 210.983C70.099 208.677 77.2398 204.42 83.0111 198.608H82.9842Z",
];

const fade: Variants = {
  hidden: { opacity: 0, y: 14, filter: "blur(6px)" },
  show: (delay: number) => ({
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.75, ease: EASE_OUT, delay },
  }),
};

export function CaremetricFooter({ columns = DEFAULT_COLUMNS }: CaremetricFooterProps) {
  return (
    <div className="cmf-page px-3 sm:px-6">
      <footer className="cmf mx-auto max-w-7xl" aria-label="Thông tin TeenSchools">
        <motion.div
          className="cmf__panel"
          initial={{ y: 40, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.9, ease: EASE_OUT }}
        >
          <span className="cmf__hue" aria-hidden="true" />

          <div className="cmf__stage">
            <div className="cmf__top">
              {/* Brand + Icon-only Contact Actions */}
              <motion.div
                className="cmf__brand-col"
                variants={fade}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-40px" }}
                custom={0.12}
              >
                <div>
                  <Link to="/" className="cmf__brand">
                    <span className="cmf__brand-badge">TS</span>
                    <span>TeenSchools</span>
                  </Link>
                  <p className="cmf__desc">
                    Nền tảng học Toán, Vật lí, Tin học Python &amp; hướng nghiệp AI dành cho học sinh Việt Nam.
                  </p>
                </div>

                <div className="cmf__actions">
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
              </motion.div>

              {/* Navigation Columns with animated underline */}
              <nav className="cmf__cols" aria-label="Liên kết chân trang">
                {columns.map((col, ci) => (
                  <div key={col.title}>
                    <motion.h2
                      className="cmf__heading"
                      variants={fade}
                      initial="hidden"
                      whileInView="show"
                      viewport={{ once: true, margin: "-40px" }}
                      custom={0.18 + ci * 0.06}
                    >
                      {col.title}
                    </motion.h2>
                    <ul className="cmf__list">
                      {col.links.map((item, li) => (
                        <motion.li
                          key={item.to}
                          variants={fade}
                          initial="hidden"
                          whileInView="show"
                          viewport={{ once: true, margin: "-40px" }}
                          custom={0.22 + ci * 0.06 + li * 0.035}
                        >
                          <Link className="cmf__link" to={item.to}>
                            {item.label}
                          </Link>
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                ))}
              </nav>
            </div>

            <motion.div
              className="cmf__meta-row"
              variants={fade}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: "-20px" }}
              custom={0.35}
            >
              <p className="cmf__copy">© 2026 TeenSchools — TS. Hoàng Thế Khải</p>
              <span className="cmf__standard">GDPT 2018 · TT 74/2026</span>
            </motion.div>

            {/* Giant architectural mark bleeding off bottom edge */}
            <div className="cmf__mark-wrap" aria-hidden="true">
              <svg className="cmf__blobs" viewBox="0 0 360 360">
                {ICON_PATHS.map((d, i) => (
                  <motion.path
                    key={i}
                    d={d}
                    className="cmf__mark-shape"
                    style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
                    initial={{ scale: 0.4, opacity: 0 }}
                    whileInView={{ scale: 1, opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ type: "spring", stiffness: 140, damping: 16, delay: 0.25 + i * 0.1 }}
                  />
                ))}
              </svg>
              <motion.p
                className="cmf__wordmark"
                initial={{ y: 50, opacity: 0 }}
                whileInView={{ y: 0, opacity: 0.06 }}
                viewport={{ once: true }}
                transition={{ duration: 1.1, ease: EASE_OUT, delay: 0.3 }}
              >
                TEENSCHOOLS
              </motion.p>
            </div>
          </div>
        </motion.div>
      </footer>
    </div>
  );
}

export default CaremetricFooter;
