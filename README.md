<p align="center">
  <img width="100%" src=".github/atelier/cover.svg" alt="TeenSchools · Mô phỏng và học tập" />
</p>

# TeenSchools Remake (v2)

**Không gian học tập tương tác với mô phỏng Vật lý, phòng Lab Python/Scratch và luyện thi.**

`Bản dựng lại · React, Vite và Three.js`

Ưu tiên ba lối vào: xem những gì học được, chạy thử trên máy và tra vị trí mã nguồn.

**ĐIỂM BẮT ĐẦU**　[Khu học tập](#tính-năng-chính) · [Yêu cầu](#yêu-cầu-môi-trường) · [Chạy trên máy](#cài-đặt-và-chạy) · [Cấu trúc thư mục](#cấu-trúc-thư-mục)

<p align="center">
  <a href="#tính-năng-chính"><img src=".github/atelier/action-1.svg" width="122" alt="Tính năng" /></a>&nbsp;
  <a href="#cài-đặt-và-chạy"><img src=".github/atelier/action-2.svg" width="122" alt="Cài đặt" /></a>
</p>

Nền tảng học tập, mô phỏng Vật lý, lập trình Python & Scratch, luyện thi THPT theo chương trình GDPT 2018 và dự phóng hướng nghiệp EduFit AI, được xây dựng lại bằng React, TypeScript, Vite, Tailwind CSS v4, Motion và Three.js với giao diện Kính Lỏng (Liquid Glass) cùng bố cục Bento Grid.

<img src=".github/atelier/chapter-1.svg" width="100%" alt="" />

## Tính năng chính

**Tìm theo mục đích:** vào phòng mô phỏng để thử thí nghiệm; vào Lab để viết code; vào phòng thi để luyện đề.

<details>
<summary>Xem danh mục đầy đủ và các tuyến trang</summary>

- **Trang chủ 3D & Hệ sinh thái (`/`)**: Hệ Mặt Trời 3D WebGL2 tương tác 8 hành tinh, đồng hồ thống kê, lộ trình Tiểu học – THCS – THPT, linh vật Corgi pixel và tìm kiếm nhanh `Ctrl+K` / `⌘K`.
- **Khoá học & Giáo trình Python 17 bài (`/khoa-hoc`, `/khoa-hoc/python`)**: 6 khoá học chuẩn GDPT 2018 và giáo trình Python 3 gồm 5 chương, 17 bài học với lý thuyết, code mẫu chạy trực tiếp, bài thực hành và bài kiểm tra chấm điểm tự động.
- **Không gian 8 phòng học (`/phong-hoc`)**: Tường kính 3D tương tác dẫn thẳng vào từng phòng học, phòng thí nghiệm và đấu trường kiến thức.
- **Phòng Mô Phỏng Vật Lý (`/phong-mo-phong`)**: 28 thí nghiệm ảo thuộc 5 lĩnh vực (Dao động & Sóng, Điện & Từ trường, Cơ học & Chất lưu, Nhiệt học, Vật lý hạt nhân) kèm nút xoay thông số và kính lúp soi công thức.
- **Phòng Lab Python & Scratch (`/phong-lab`)**: Trình soạn thảo và chạy Python 3 (kèm đồ hoạ Turtle) và khối lệnh Scratch ngay trên trình duyệt, không cần cài đặt.
- **Luyện thi & Phòng thi (`/luyen-thi`, `/phong-thi`)**: 15 đề thi theo mục tiêu điểm, 57 chuyên đề GDPT 2018 và ngân hàng 197 câu hỏi Toán – Vật lý 10–12 chấm điểm tức thì.
- **3 Trò chơi học tập (`/dau-truong-vat-ly`, `/nu-hoang-toan-hoc`, `/vua-ban-phim`)**: Vật Lý Vương (100 câu), Nữ Hoàng Toán Học (135 câu) với 3 quyền trợ giúp và Vua Bàn Phím gõ 10 ngón đo WPM.
- **Vật lý & Đời sống (`/vat-ly-doi-song`)**: 36 bài học kèm video thực nghiệm ngắn phân theo 6 nhóm hiện tượng.
- **EduFit AI Hướng nghiệp (`/edufit`)**: Khảo sát RIASEC 60 câu với biểu đồ Radar 6 trục, đối chiếu 170 ngành học và 61 trường đại học theo 3 phân vùng trúng tuyển.
- **Kho tài liệu (`/kho-tai-lieu`)**: 11 chuyên đề Toán, Vật lý, Tin học và Hướng nghiệp kèm hộp thư mục tương tác 3D.
- **Cổng học viên mẫu (`/hoc-vien`, `/dang-nhap`)**: Lưu cục bộ trên trình duyệt tiến độ học Python, lịch sử làm đề, điểm trò chơi và nhiệm vụ lớp học mẫu.

</details>

## Yêu cầu môi trường

- Node.js 20 trở lên
- npm 10 trở lên

## Cài đặt và chạy

```bash
git clone https://github.com/broamstuck-cybr/remake.git
cd remake
npm install
npm run dev
```

Build bản sản phẩm tĩnh:

```bash
npm run build
npm run preview
```

<img src=".github/atelier/chapter-2.svg" width="100%" alt="" />

## Cấu trúc thư mục

- `src/components/pinui/` — 25 thành phần giao diện tương tác (Navbar, OrbitHero, LiquidTabs, ThermalDial, FileBox, SearchCard, v.v.).
- `src/components/motionsites/` — 4 bố cục trang chính (`InnovationGlassShell`, `PrismaCourseTheater`, `SpatialRoomsWall`, `PlanetaryRefractionStage`).
- `src/components/sok/` — Các thành phần hiệu ứng kính, chuyển động cuộn và biểu đồ dữ liệu.
- `src/components/bridges/` — Cầu nối React cho Hệ Mặt Trời 3D và linh vật Corgi.
- `src/pages/` — Toàn bộ 18 tuyến trang của ứng dụng.
- `src/data/` — Dữ liệu khoá học, thí nghiệm, câu hỏi, đề thi, tài liệu và danh mục trường đại học.
- `docs/RESOURCE_MAP.md` — Bảng ánh xạ đầy đủ 79 thành phần giao diện đã sử dụng.

## Bản quyền

Phát hành theo giấy phép MIT. Xem chi tiết tại [LICENSE](LICENSE).

---

**Tài liệu chọn lọc**　[Chạy trên máy](#cài-đặt-và-chạy) · [Cấu trúc thư mục](#cấu-trúc-thư-mục) · [Quay lên đầu](#teenschools-remake-v2)
