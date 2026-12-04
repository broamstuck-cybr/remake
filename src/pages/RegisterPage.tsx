import { ChatCircleDots, CheckCircle, PhoneCall } from "@phosphor-icons/react";
import founderData from "../data/founder.json";
import { PlanetaryRefractionStage } from "../components/motionsites/PlanetaryRefractionStage";
import { ContactForm, type ContactFormValues } from "../components/pinui";
import { useToast } from "../components/sok";

export function RegisterPage() {
  const { pushToast } = useToast();

  const handleSuccess = (values: ContactFormValues) => {
    pushToast("Đã gửi đăng ký", `Ghi nhận tư vấn cho ${values.name} (${values.grade}).`, "success");
  };

  return (
    <main className="mx-auto w-full max-w-[1280px] space-y-10 px-4 pt-28 pb-24 md:px-6">
      {/* 1. PlanetaryRefractionStage Header */}
      <PlanetaryRefractionStage
        kicker="Tư vấn lộ trình cá nhân hóa"
        badge="Phản hồi trong 24h"
        title="Đăng ký tư vấn học tập"
        subtitle="Để lại thông tin khối lớp và mục tiêu điểm số để nhận gợi ý khóa học Python, Toán 8+ hoặc hướng nghiệp EduFit."
      />

      {/* 2. ContactForm + Consultation Card */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ContactForm
            title="Thông tin đăng ký tư vấn"
            onSubmitSuccess={handleSuccess}
          />
        </div>

        <aside className="flex flex-col justify-between gap-6 lg:col-span-5">
          <div className="liquid-glass rounded-3xl p-6 md:p-8">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--signal)]">
              Hỗ trợ trực tiếp
            </p>
            <h2 className="font-display-serif mt-2 text-2xl font-semibold text-[var(--fg)]">
              Kết nối nhanh qua Zalo & Hotline
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--fg-muted)]">
              Phụ huynh và học sinh có thể trao đổi trực tiếp về lịch học, bộ đề luyện thi hoặc cách sử dụng phòng Lab.
            </p>

            <ul className="mt-5 space-y-2.5 text-xs text-[var(--fg)]">
              <li className="flex items-center gap-2">
                <CheckCircle size={16} className="shrink-0 text-[var(--signal)]" weight="fill" />
                <span>Đánh giá nền tảng Toán, Lý, Tin miễn phí</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle size={16} className="shrink-0 text-[var(--signal)]" weight="fill" />
                <span>Gợi ý lộ trình phù hợp từng khối lớp 1–12</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle size={16} className="shrink-0 text-[var(--signal)]" weight="fill" />
                <span>Hướng dẫn tạo mã lớp học cho nhóm bạn</span>
              </li>
            </ul>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-[var(--border)] pt-5">
              <a
                href={`tel:${founderData.contact.phone.replace(/\s+/g, "")}`}
                className="btn-glass btn-glass-accent"
              >
                <PhoneCall size={16} weight="bold" />
                {founderData.contact.phone}
              </a>
              <a
                href={founderData.contact.facebookMain}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-glass"
              >
                <ChatCircleDots size={16} />
                Fanpage hỗ trợ
              </a>
            </div>
          </div>

          <div className="liquid-glass rounded-3xl p-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
              Email liên hệ
            </p>
            <p className="mt-1 text-base font-bold text-[var(--fg)]">
              {founderData.contact.email}
            </p>
            <p className="mt-1 text-xs text-[var(--fg-muted)]">
              Tiếp nhận yêu cầu từ Thứ 2 đến Chủ nhật (08:00 – 21:00).
            </p>
          </div>
        </aside>
      </section>
    </main>
  );
}

export default RegisterPage;
