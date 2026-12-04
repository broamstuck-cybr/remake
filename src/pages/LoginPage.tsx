import { useNavigate } from "react-router-dom";
import studentDemo from "../data/student-demo.json";
import { saveStudentSession } from "../lib/storage";
import { HaloSignIn, type HaloSignInValues } from "../components/pinui";
import { useToast } from "../components/sok";

export function LoginPage() {
  const navigate = useNavigate();
  const { pushToast } = useToast();

  const handleDemoLogin = () => {
    saveStudentSession({
      signedIn: true,
      name: studentDemo.student.name,
      grade: studentDemo.student.grade,
      className: studentDemo.student.className,
    });
    pushToast("Đăng nhập thành công", "Đã vào tài khoản Học viên mẫu.", "success");
    navigate("/hoc-vien");
  };

  const handleCustomLogin = (values: HaloSignInValues) => {
    const cleanName = values.name.trim() || studentDemo.student.name;
    saveStudentSession({
      signedIn: true,
      name: cleanName,
      grade: values.grade || "Khối 10",
      className: `Lớp ${values.grade || "Khối 10"} — Học tập`,
    });
    pushToast("Đăng nhập thành công", `Chào mừng ${cleanName} đến cổng học viên.`, "success");
    navigate("/hoc-vien");
  };

  return (
    <main className="mx-auto flex min-h-[calc(100dvh-160px)] w-full max-w-[1280px] items-center justify-center px-4 pt-28 pb-24 md:px-6">
      <HaloSignIn
        title="Cổng học viên TeenSchools"
        subtitle="Chọn vào nhanh bằng hồ sơ mẫu hoặc nhập tên hiển thị để lưu tiến độ ngay trên trình duyệt."
        onDemoLogin={handleDemoLogin}
        onCustomLogin={handleCustomLogin}
      />
    </main>
  );
}

export default LoginPage;
