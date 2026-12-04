import { Suspense, lazy, useEffect, useState } from "react";
import { HashRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AmbientField } from "./components/AmbientField";
import { PixelCorgiBridge } from "./components/bridges/PixelCorgiBridge";
import { CaremetricFooter, LunaNavbar, SearchCard } from "./components/pinui";
import { GlassToastProvider, SkeletonGrid, ThreeUIDock } from "./components/sok";

const HomePage = lazy(() => import("./pages/HomePage"));
const CoursesPage = lazy(() => import("./pages/CoursesPage"));
const PythonCoursePage = lazy(() => import("./pages/PythonCoursePage"));
const RoomsHubPage = lazy(() => import("./pages/RoomsHubPage"));
const SimLabPage = lazy(() => import("./pages/SimLabPage"));
const CodeLabPage = lazy(() => import("./pages/CodeLabPage"));
const ExamPrepPage = lazy(() => import("./pages/ExamPrepPage"));
const ExamRoomPage = lazy(() => import("./pages/ExamRoomPage"));
const PhysicsArenaPage = lazy(() => import("./pages/PhysicsArenaPage"));
const MathQueenPage = lazy(() => import("./pages/MathQueenPage"));
const TypingKingPage = lazy(() => import("./pages/TypingKingPage"));
const PhysicsLifePage = lazy(() => import("./pages/PhysicsLifePage"));
const EduFitPage = lazy(() => import("./pages/EduFitPage"));
const DocsLibraryPage = lazy(() => import("./pages/DocsLibraryPage"));
const StudentPortalPage = lazy(() => import("./pages/StudentPortalPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const FounderPage = lazy(() => import("./pages/FounderPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));

function ScrollToTopOnRoute() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);
  return null;
}

function AppShell() {
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setSearchOpen(true);
    window.addEventListener("ts:open-search", onOpen);
    return () => window.removeEventListener("ts:open-search", onOpen);
  }, []);

  return (
    <div className="relative min-h-[100dvh] text-[var(--fg)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[90] focus:rounded-full focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[var(--accent-ink)]"
      >
        Chuyển tới nội dung chính
      </a>

      <AmbientField />
      <LunaNavbar onOpenSearch={() => setSearchOpen(true)} />
      <SearchCard open={searchOpen} onOpenChange={setSearchOpen} showInlineTrigger={false} />

      <div id="main-content" className="relative z-10 min-h-[75dvh]">
        <ScrollToTopOnRoute />
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-4 pt-28 pb-24">
              <SkeletonGrid count={6} />
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/khoa-hoc" element={<CoursesPage />} />
            <Route path="/khoa-hoc/python" element={<PythonCoursePage />} />
            <Route path="/phong-hoc" element={<RoomsHubPage />} />
            <Route path="/phong-mo-phong" element={<SimLabPage />} />
            <Route path="/phong-lab" element={<CodeLabPage />} />
            <Route path="/luyen-thi" element={<ExamPrepPage />} />
            <Route path="/phong-thi" element={<ExamRoomPage />} />
            <Route path="/dau-truong-vat-ly" element={<PhysicsArenaPage />} />
            <Route path="/nu-hoang-toan-hoc" element={<MathQueenPage />} />
            <Route path="/vua-ban-phim" element={<TypingKingPage />} />
            <Route path="/vat-ly-doi-song" element={<PhysicsLifePage />} />
            <Route path="/edufit" element={<EduFitPage />} />
            <Route path="/kho-tai-lieu" element={<DocsLibraryPage />} />
            <Route path="/hoc-vien" element={<StudentPortalPage />} />
            <Route path="/dang-nhap" element={<LoginPage />} />
            <Route path="/tac-gia" element={<FounderPage />} />
            <Route path="/dang-ky" element={<RegisterPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>

      <CaremetricFooter />
      <div className="h-16" aria-hidden="true" />
      <ThreeUIDock onOpenSearch={() => setSearchOpen(true)} />
      <PixelCorgiBridge />
    </div>
  );
}

export default function App() {
  return (
    <GlassToastProvider>
      <HashRouter>
        <AppShell />
      </HashRouter>
    </GlassToastProvider>
  );
}
