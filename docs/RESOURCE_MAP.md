# TeenSchools v2 — Resource Mapping (`SOURCEOFKNOWLEDGEFORAI`)

Tài liệu đối chiếu 100% thành phần thực tế đang được nhập khẩu và hiển thị trong ứng dụng (`4` mẫu MotionSites + `25` thành phần PinUI + `50` thành phần CodeFronts / LucianLabs / ThreeUI = `79` tài nguyên).

## 1. MotionSites (`4 / 4`)

| # | Mẫu gốc | Thành phần cài đặt | Trang áp dụng |
| :--- | :--- | :--- | :--- |
| 1 | `motionsites/prompts/landing-page/innovation-landing.md` | `src/components/motionsites/InnovationGlassShell.tsx` | `HomePage.tsx`, `FounderPage.tsx` |
| 2 | `motionsites/prompts/landing-page/prisma-landing.md` | `src/components/motionsites/PrismaCourseTheater.tsx` | `CoursesPage.tsx`, `ExamPrepPage.tsx` |
| 3 | `motionsites/prompts/dashboard/spatial-closet.md` | `src/components/motionsites/SpatialRoomsWall.tsx` | `RoomsHubPage.tsx` |
| 4 | `motionsites/prompts/science/planetary-pulse.md` | `src/components/motionsites/PlanetaryRefractionStage.tsx` | `PhysicsLifePage.tsx`, `EduFitPage.tsx`, `RegisterPage.tsx` |

## 2. PinUI (`25 / 25`)

| # | Nguồn PinUI | Thành phần cài đặt (`src/components/pinui/`) | Trang / Khu vực áp dụng |
| :--- | :--- | :--- | :--- |
| 1 | `blocx/luna-hero/LunaNavbar.tsx` | `LunaNavbar.tsx` | `src/App.tsx` (Toàn site) |
| 2 | `blocx/orbit-hero/OrbitHero.tsx` | `OrbitHero.tsx` | `HomePage.tsx` |
| 3 | `blocx/storybook-hero/StorybookHero.tsx` | `StorybookHero.tsx` | `CoursesPage.tsx`, `DocsLibraryPage.tsx`, `ExamPrepPage.tsx` |
| 4 | `blocx/odometer-pricing/OdometerPricing.tsx` | `OdometerStats.tsx` | `HomePage.tsx` |
| 5 | `blocx/smart-pricing/SmartPricing.tsx` | `SmartTrackCards.tsx` | `ExamPrepPage.tsx` |
| 6 | `blocx/halo-sign-in/HaloSignIn.tsx` | `HaloSignIn.tsx` | `LoginPage.tsx` |
| 7 | `blocx/contact-form/ContactForm.tsx` | `ContactForm.tsx` | `RegisterPage.tsx` |
| 8 | `blocx/caremetric-footer/CaremetricFooter.tsx` | `CaremetricFooter.tsx` | `src/App.tsx` (Toàn site) |
| 9 | `registry/liquid-tabs/LiquidTabs.tsx` | `LiquidTabs.tsx` | `EduFitPage.tsx`, `StudentPortalPage.tsx`, `ExamPrepPage.tsx`, `TypingKingPage.tsx` |
| 10 | `registry/theme-switch/ThemeSwitch.tsx` | `ThemeSwitch.tsx` | `LunaNavbar.tsx`, `ThreeUIDock.tsx` |
| 11 | `registry/selection-list/SelectionList.tsx` | `SelectionList.tsx` | `HomePage.tsx`, `ExamRoomPage.tsx` |
| 12 | `registry/search-card/SearchCard.tsx` | `SearchCard.tsx` | `src/App.tsx` (`⌘K / Ctrl+K` toàn site) |
| 13 | `registry/chips/Chips.tsx` | `Chips.tsx` | `SimLabPage.tsx`, `PhysicsLifePage.tsx`, `DocsLibraryPage.tsx`, `EduFitPage.tsx`, `TypingKingPage.tsx` |
| 14 | `registry/task-card/TaskCard.tsx` | `TaskCard.tsx` | `StudentPortalPage.tsx`, `PythonCoursePage.tsx` |
| 15 | `registry/reader-card/ReaderCard.tsx` | `ReaderCard.tsx` | `PythonCoursePage.tsx`, `TabMethodology.tsx` |
| 16 | `registry/file-box/FileBox.tsx` | `FileBox.tsx` | `DocsLibraryPage.tsx` |
| 17 | `registry/calendar-card/CalendarCard.tsx` | `CalendarCard.tsx` | `StudentPortalPage.tsx` |
| 18 | `registry/presence-cards/PresenceCards.tsx` | `PresenceCards.tsx` | `HomePage.tsx`, `RoomsHubPage.tsx` |
| 19 | `registry/progress-image/ProgressImage.tsx` | `ProgressImage.tsx` | `StudentPortalPage.tsx` |
| 20 | `registry/swap-card/SwapCard.tsx` | `SwapCard.tsx` | `CoursesPage.tsx` |
| 21 | `registry/magnify/Magnify.tsx` | `Magnify.tsx` | `SimLabPage.tsx` |
| 22 | `registry/thermal-dial/ThermalDial.tsx` | `ThermalDial.tsx` | `SimLabPage.tsx`, `TabNationalSurvey.tsx` |
| 23 | `registry/balance-card/BalanceCard.tsx` | `BalanceCard.tsx` | `StudentPortalPage.tsx`, `QuizArenaEngine.tsx` |
| 24 | `registry/session-list/SessionList.tsx` | `SessionList.tsx` | `StudentPortalPage.tsx`, `ExamRoomPage.tsx` |
| 25 | `registry/copy-paste-pad/CopyPastePad.tsx` | `CopyPastePad.tsx` | `PythonCoursePage.tsx`, `CodeLabPage.tsx`, `SimLabPage.tsx` |

## 3. CodeFronts, LucianLabs & ThreeUI (`50 / 50`)

### CodeFronts CSS & Primitives (`30`)

| # | Nguồn CodeFronts | Tệp cài đặt (`src/`) |
| :--- | :--- | :--- |
| 1–18 | `design-styles/css-liquid-glass-effects/*` (`card-with-hover-refraction`, `svg-displacement-map`, `button-with-glossy-highlight`, `navigation-bar`, `sidebar-navigation`, `modal-dialog-window`, `input-form-fields`, `accordion-component`, `dropdown-menu`, `slider-range-input`, `toast-notification`, `tooltip-popover`, `loading-skeleton`, `multi-step-form-wizard`, `liquid-gooey-toggle-switch`) & `css-glassmorphism/*` (`inner-rim-highlight-glass`, `adaptive-dark-and-light-glass`, `backdrop-filter-fallback-recipe`) | `src/styles/liquid-glass.css`, `src/styles/tokens.css`, `src/components/AmbientField.tsx`, `src/components/sok/GlassPrimitives.tsx` |
| 19–25 | `layouts/css-bento-grid-layouts/*` (`apple-style-product-feature-showcase`, `saas-feature-value-prop-matrix`, `analytics-dashboard-overview`, `creative-portfolio-bento-grid`, `e-commerce-bento-category-hub`) & `components/css-3d-tilt-hover-cards/*` (`course-skill-learning-card`, `dashboard-analytics-kpi-widget-card`) | `src/styles/liquid-glass.css` (`.bento-grid-12`, `.glass-refract-card`), `GlassTiltCard`, `HomePage.tsx`, `CoursesPage.tsx`, `StudentPortalPage.tsx` |
| 26–30 | `components/css-stepper-designs/*` (`css-glassmorphism-stepper-ui`, `css-circular-step-progress-indicator`), `layouts/css-timelines/neon-left-rail`, `navigation/css-liquid-glass-navbars/*` (`sliding-capsule-active-tab`, `high-contrast-accessible-navbar`) | `GlassStepper`, `CircularProgressRing`, `NeonLeftRail`, `LunaNavbar.tsx`, `PythonCoursePage.tsx`, `DocsLibraryPage.tsx`, `ExamRoomPage.tsx`, `FounderPage.tsx` |

### LucianLabs MIT Charts & Motion (`16`)

| # | Nguồn LucianLabs | Thành phần cài đặt | Trang áp dụng |
| :--- | :--- | :--- | :--- |
| 31 | `interface/151-contribution-heatmap.md` | `ContributionHeatmap` (`LucianCharts.tsx`) | `StudentPortalPage.tsx` |
| 32 | `interface/154-radar-comparison.md` | `RiasecRadarChart` (`LucianCharts.tsx`) | `TabNationalSurvey.tsx` |
| 33 | `interface/163-bullet-target.md` | `BulletTargetBar` (`LucianCharts.tsx`) | `TabSchoolsForecast.tsx` |
| 34 | `interface/152-treemap-drilldown.md` | `TreemapDrilldown` (`LucianCharts.tsx`) | `ExamPrepPage.tsx` |
| 35 | `interface/165-forecast-band.md` | `ForecastBandChart` (`LucianCharts.tsx`) | `TabNationalSurvey.tsx` |
| 36 | `animation/223-sticky-stack-cards.md` | `StickyStackCards` (`LucianMotion.tsx`) | `HomePage.tsx` |
| 37 | `animation/251-stagger-reveal-grid.md` | `StaggerRevealGrid` (`LucianMotion.tsx`) | `PhysicsLifePage.tsx` |
| 38 | `animation/260-word-fill-paragraph.md` | `WordFillParagraph` (`LucianMotion.tsx`) | `HomePage.tsx`, `FounderPage.tsx` |
| 39 | `animation/237-line-mask-reveal.md` | `LineMaskReveal` (`LucianMotion.tsx`) | `RoomsHubPage.tsx` |
| 40 | `animation/228-glow-border-cards.md` | `GlowBorderCard` (`LucianMotion.tsx`) | `HomePage.tsx` |
| 41 | `animation/335-direction-aware-tiles.md` | `DirectionAwareTile` (`LucianMotion.tsx`) | `SimLabPage.tsx` |
| 42 | `animation/281-marker-highlight.md` | `MarkerHighlight` (`LucianMotion.tsx`) | `CoursesPage.tsx` |
| 43 | `animation/220-quote-share-tooltip.md` | `QuoteShareReader` (`LucianMotion.tsx`) | `PhysicsLifePage.tsx` |
| 44 | `animation/245-text-scramble-decode.md` | `TextScramble` (`LucianMotion.tsx`) | `RoomsHubPage.tsx` |
| 45 | `animation/318-scroll-draw-route.md` | `ScrollDrawRoute` (`LucianMotion.tsx`) | `HomePage.tsx` |
| 46 | `animation/205-wave-letters.md` | `WaveLetters` (`LucianMotion.tsx`) | `RoomsHubPage.tsx` |

### ThreeUI (`4`)

| # | Nguồn ThreeUI | Thành phần cài đặt | Trang áp dụng |
| :--- | :--- | :--- | :--- |
| 47 | `threeui/items/backgrounds/orrery.md` | `SolarSystemBridge.tsx` (Vành quỹ đạo đồng tâm) | `HomePage.tsx` |
| 48 | `threeui/items/backgrounds/constellation-field.md` | `AmbientField.tsx` (Canvas bụi sao nền mật độ thấp) | `src/App.tsx` (Toàn site) |
| 49 | `threeui/items/hero/advanced-glass-material.md` | `src/styles/tokens.css` (Biến quang học kính) | Toàn site |
| 50 | `threeui/items/css/animated-top-dock/glass.md` | `ThreeUIDock.tsx` | `src/App.tsx` (Toàn site) |
