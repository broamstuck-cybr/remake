import { useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle,
  Flame,
  GraduationCap,
  PaperPlaneTilt,
  Plus,
  SignIn,
  UploadSimple,
  UsersThree,
} from "@phosphor-icons/react";
import studentDemo from "../data/student-demo.json";
import {
  getCompletedPythonLessons,
  getExamHistory,
  getGameScores,
  getJoinedClasses,
  getPythonQuizScores,
  getStudentSession,
  getTasksDone,
  joinClassCode,
  toggleTaskDone,
} from "../lib/storage";
import {
  BalanceCard,
  CalendarCard,
  LiquidTabs,
  ProgressImage,
  SessionList,
  TaskCard,
  type SessionListItem,
} from "../components/pinui";
import {
  ContributionHeatmap,
  GlassModal,
  useToast,
} from "../components/sok";

const CLASSROOM_TABS = [
  { id: "assignments", label: "Bài tập & Đề thi" },
  { id: "attendance", label: "Điểm danh" },
  { id: "members", label: "Thành viên" },
  { id: "submit", label: "Nộp bài tập" },
];

export function StudentPortalPage() {
  const { pushToast } = useToast();
  const session = useMemo(() => getStudentSession(), []);
  const pyDone = useMemo(() => getCompletedPythonLessons(), []);
  const pyScores = useMemo(() => getPythonQuizScores(), []);
  const examHistory = useMemo(() => getExamHistory(), []);
  const physicsScores = useMemo(() => getGameScores("physics"), []);
  const mathScores = useMemo(() => getGameScores("math"), []);
  const typingScores = useMemo(() => getGameScores("typing"), []);

  const [tasksDone, setTasksDone] = useState<Record<string, boolean>>(() => getTasksDone());
  const [joinedClasses, setJoinedClasses] = useState<string[]>(() => getJoinedClasses());
  const [activeTab, setActiveTab] = useState<string>("assignments");
  const [joinOpen, setJoinOpen] = useState(false);
  const [classCodeInput, setClassCodeInput] = useState("");
  const [submissionTitle, setSubmissionTitle] = useState("");
  const [submissionNote, setSubmissionNote] = useState("");
  const [selectedFileName, setSelectedFileName] = useState("");

  const demoClass = studentDemo.classes[0];

  const avgScore = useMemo(() => {
    const pyVals = Object.values(pyScores);
    const examVals = examHistory.map((e) => e.score);
    const all = [...pyVals, ...examVals];
    if (all.length === 0) return 8.5;
    const sum = all.reduce((acc, v) => acc + v, 0);
    return Number((sum / all.length).toFixed(1));
  }, [pyScores, examHistory]);

  const totalXp = useMemo(() => {
    return (
      studentDemo.student.xp +
      pyDone.length * 35 +
      examHistory.length * 25 +
      (physicsScores.length + mathScores.length + typingScores.length) * 15
    );
  }, [pyDone.length, examHistory.length, physicsScores.length, mathScores.length, typingScores.length]);

  const taskItems = useMemo(
    () =>
      demoClass.assignments.map((a) => ({
        id: a.id,
        title: a.title,
        meta: `Hạn: ${a.due}${a.score ? ` · Điểm: ${a.score}` : ""}`,
        done: Boolean(tasksDone[a.id]),
      })),
    [demoClass.assignments, tasksDone]
  );

  const recentSessions: SessionListItem[] = useMemo(() => {
    const items: SessionListItem[] = [];

    for (const ex of examHistory.slice(0, 4)) {
      items.push({
        id: `exam-${ex.id}`,
        title: `Đề ${ex.subject} · Khối ${ex.grade}`,
        meta: `${ex.correct}/${ex.total} câu đúng · ${ex.date}`,
        badge: `${ex.score} đ`,
      });
    }

    for (const lessonId of pyDone.slice(-3).reverse()) {
      const sc = pyScores[String(lessonId)];
      items.push({
        id: `py-${lessonId}`,
        title: `Python Bài ${String(lessonId).padStart(2, "0")}`,
        meta: "Hoàn thành thực hành",
        badge: sc !== undefined ? `${sc} đ` : "Đã xong",
      });
    }

    const latestGame = [...physicsScores, ...mathScores, ...typingScores][0];
    if (latestGame) {
      items.push({
        id: `game-${latestGame.date}`,
        title:
          latestGame.game === "physics"
            ? "Đấu trường Vật Lý Vương"
            : latestGame.game === "math"
              ? "Nữ Hoàng Toán Học"
              : "Vua Bàn Phím",
        meta: `${latestGame.metric} · ${latestGame.date}`,
        badge: `${latestGame.score}`,
      });
    }

    return items;
  }, [examHistory, pyDone, pyScores, physicsScores, mathScores, typingScores]);

  const activeDays = useMemo(() => {
    const days: number[] = [];
    studentDemo.studyHeatmap.forEach((val, idx) => {
      if (val > 0) days.push(idx + 1);
    });
    return days;
  }, []);

  const handleToggleTask = (id: string) => {
    const next = toggleTaskDone(id);
    setTasksDone({ ...next });
  };

  const handleJoinClass = (e: FormEvent) => {
    e.preventDefault();
    const clean = classCodeInput.trim().toUpperCase();
    if (clean.length < 3) {
      pushToast("Mã lớp chưa hợp lệ", "Vui lòng nhập tối thiểu 3 ký tự.", "warn");
      return;
    }
    const next = joinClassCode(clean);
    setJoinedClasses(next);
    setClassCodeInput("");
    setJoinOpen(false);
    pushToast("Tham gia lớp học", `Đã thêm mã lớp ${clean}.`, "success");
  };

  const handleSubmitHomework = (e: FormEvent) => {
    e.preventDefault();
    if (!submissionTitle.trim()) {
      pushToast("Thiếu tên bài tập", "Vui lòng nhập tên bài tập cần nộp.", "warn");
      return;
    }
    pushToast("Nộp bài thành công", `Đã ghi nhận "${submissionTitle.trim()}".`, "success");
    setSubmissionTitle("");
    setSubmissionNote("");
    setSelectedFileName("");
  };

  return (
    <main className="mx-auto w-full max-w-[1280px] space-y-8 px-4 pt-28 pb-24 md:px-6">
      {/* 1. Student Profile Header */}
      <section aria-label="Hồ sơ học viên" className="glass-tray">
        <div className="glass-core liquid-glass flex flex-col gap-6 p-6 md:flex-row md:items-center md:justify-between md:p-8">
          <div className="flex items-start gap-4">
            <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-glass)] bg-[var(--accent-soft)] text-[var(--accent)]">
              <GraduationCap size={28} weight="light" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[var(--border-glass)] bg-[var(--surface)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--signal)]">
                  {session.grade}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-glass)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent)]">
                  <Flame size={12} weight="fill" />
                  {studentDemo.student.streakDays} ngày liên tiếp
                </span>
              </div>
              <h1 className="font-display-serif mt-2 text-2xl font-semibold text-[var(--fg)] sm:text-3xl">
                {session.name}
              </h1>
              <p className="mt-1 text-xs text-[var(--fg-muted)]">
                {session.className} · GV phụ trách: {studentDemo.student.teacher}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setJoinOpen(true)}
              className="btn-glass btn-glass-accent"
            >
              <Plus size={16} weight="bold" />
              Vào lớp mới
            </button>
            {!session.signedIn && (
              <Link to="/dang-nhap" className="btn-glass">
                <SignIn size={16} />
                Đổi hồ sơ
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 2. Top Metrics Row: BalanceCard (XP & Avg Score) + ContributionHeatmap */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          <BalanceCard
            label="Tổng điểm tích lũy"
            value={totalXp}
            unit="XP"
            delta={`${pyDone.length}/17 bài Python`}
            footer={
              <div className="flex items-center justify-between text-xs text-[var(--fg-muted)]">
                <span>Điểm trung bình hiện tại</span>
                <span className="font-mono font-bold text-[var(--accent)] tabular-nums">
                  {avgScore} / 10
                </span>
              </div>
            }
          />
          <ProgressImage
            label="Tiến độ Python Lớp 10"
            percent={Math.round((pyDone.length / 17) * 100)}
            sub={`${pyDone.length}/17 bài đã hoàn thành`}
          />
        </div>

        <div className="lg:col-span-7">
          <ContributionHeatmap
            counts={studentDemo.studyHeatmap}
            title="Biểu đồ chuyên cần 28 ngày"
            unit="bài"
          />
        </div>
      </section>

      {/* 3. Checklist + Calendar + Recent Sessions */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <TaskCard
            title="Nhiệm vụ tuần này"
            tasks={taskItems}
            onToggle={handleToggleTask}
          />
        </div>

        <div className="lg:col-span-3">
          <CalendarCard activeDays={activeDays} monthLabel="Lịch học tháng" />
        </div>

        <div className="lg:col-span-4">
          <SessionList items={recentSessions} title="Hoạt động gần đây" />
        </div>
      </section>

      {/* 4. Classroom Tabs */}
      <section aria-label="Không gian lớp học" className="liquid-glass rounded-3xl p-6 md:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
              Lớp học đã tham gia: {joinedClasses.join(" · ")}
            </p>
            <h2 className="mt-1 text-xl font-bold text-[var(--fg)]">{demoClass.title}</h2>
          </div>
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--fg-muted)]">
            <UsersThree size={16} />
            {demoClass.membersCount} học viên
          </span>
        </div>

        <LiquidTabs tabs={CLASSROOM_TABS} activeId={activeTab} onChange={setActiveTab}>
          {activeTab === "assignments" && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {demoClass.assignments.map((item) => {
                const done = Boolean(tasksDone[item.id]);
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
                  >
                    <div>
                      <span className="font-mono text-[11px] text-[var(--fg-dim)]">
                        Hạn: {item.due}
                      </span>
                      <h3 className="mt-1.5 text-sm font-bold text-[var(--fg)]">{item.title}</h3>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3">
                      <span
                        className={`font-mono text-xs font-semibold ${
                          done ? "text-[var(--ok)]" : "text-[var(--accent)]"
                        }`}
                      >
                        {done ? "Đã hoàn thành" : "Đang mở"}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleTask(item.id)}
                        className="btn-glass !min-h-[34px] !px-3 !py-1 text-xs"
                      >
                        {done ? "Mở lại" : "Đánh dấu"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === "attendance" && (
            <div className="space-y-2.5">
              {demoClass.attendance.map((row) => (
                <div
                  key={row.date}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-[var(--fg)]">{row.date}</div>
                    <div className="text-xs text-[var(--fg-muted)]">{row.note}</div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-glass)] bg-[var(--signal-soft)] px-3 py-1 font-mono text-xs font-semibold text-[var(--signal)]">
                    <CheckCircle size={14} weight="fill" />
                    {row.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          {activeTab === "members" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
              {demoClass.members.map((member) => (
                <div
                  key={member}
                  className="flex items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-soft)] font-mono text-xs font-bold text-[var(--accent)]">
                    {member.slice(-2)}
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-[var(--fg)]">{member}</div>
                    <div className="text-[11px] text-[var(--fg-dim)]">Thành viên lớp</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "submit" && (
            <form onSubmit={handleSubmitHomework} className="max-w-xl space-y-4">
              <div>
                <label htmlFor="hw-title" className="mb-1.5 block text-xs font-semibold text-[var(--fg)]">
                  Tên bài tập
                </label>
                <input
                  id="hw-title"
                  type="text"
                  value={submissionTitle}
                  onChange={(e) => setSubmissionTitle(e.target.value)}
                  placeholder="Ví dụ: Bài 02 — Phép chia lấy dư"
                  className="glass-input"
                />
              </div>

              <div>
                <label htmlFor="hw-file" className="mb-1.5 block text-xs font-semibold text-[var(--fg)]">
                  Đính kèm tệp (.py, .pdf, .docx)
                </label>
                <label
                  htmlFor="hw-file"
                  className="flex min-h-[44px] cursor-pointer items-center justify-between rounded-2xl border border-dashed border-[var(--border-glass)] bg-[var(--surface)] px-4 py-2.5 text-xs text-[var(--fg-muted)] hover:border-[var(--accent)]"
                >
                  <span>{selectedFileName || "Chọn tệp từ máy tính..."}</span>
                  <UploadSimple size={16} className="text-[var(--accent)]" />
                </label>
                <input
                  id="hw-file"
                  type="file"
                  accept=".py,.txt,.pdf,.docx,.png,.jpg"
                  className="sr-only"
                  onChange={(e) => setSelectedFileName(e.target.files?.[0]?.name ?? "")}
                />
              </div>

              <div>
                <label htmlFor="hw-note" className="mb-1.5 block text-xs font-semibold text-[var(--fg)]">
                  Ghi chú cho giáo viên
                </label>
                <textarea
                  id="hw-note"
                  rows={3}
                  value={submissionNote}
                  onChange={(e) => setSubmissionNote(e.target.value)}
                  placeholder="Mô tả ngắn cách giải hoặc câu hỏi cần giải đáp..."
                  className="glass-textarea"
                />
              </div>

              <button type="submit" className="btn-glass btn-glass-accent">
                <PaperPlaneTilt size={16} weight="bold" />
                Gửi bài tập
              </button>
            </form>
          )}
        </LiquidTabs>
      </section>

      {/* 5. Join Class Modal */}
      <GlassModal
        open={joinOpen}
        onClose={() => setJoinOpen(false)}
        title="Tham gia lớp học bằng mã"
        subtitle="Nhập mã lớp do giáo viên cung cấp (ví dụ: TS-PY10, TS-LY12)"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleJoinClass} className="space-y-4">
          <input
            type="text"
            value={classCodeInput}
            onChange={(e) => setClassCodeInput(e.target.value)}
            placeholder="Nhập mã lớp..."
            aria-label="Mã lớp học"
            className="glass-input uppercase"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setJoinOpen(false)} className="btn-glass">
              Đóng
            </button>
            <button type="submit" className="btn-glass btn-glass-accent">
              Tham gia
            </button>
          </div>
        </form>
      </GlassModal>
    </main>
  );
}

export default StudentPortalPage;
