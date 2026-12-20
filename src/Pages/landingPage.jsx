// Pages/landingPage.jsx
// Adapted from MagicPath "IELTS Landing Page" (sparklingly-tide-6083)
// Brand: AIELTS · Full-page Framer Motion choreography, living micro-widgets & scroll parallax
import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion as Motion,
  useInView,
  useScroll,
  useSpring,
} from "framer-motion";
import { useNavigate } from "react-router";
import {
  FeatureCard,
  PricingCard,
  StackedButton,
  Testimonial,
} from "@/components/landingPage/landingSections";

const VIEWPORT_REVEAL = { once: true, amount: 0.12 };
const EASE_SPRING = [0.22, 1, 0.36, 1];

const LandingPage = () => {
  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen w-full overflow-x-clip bg-[#fafafc] text-[#1e1b4b]">
        <Nav />
        <Hero />
        <StatsStrip />
        <Features />
        <HowItWorks />
        <Testimonials />
        <Pricing />
        <CTA />
        <Footer />
      </div>
    </MotionConfig>
  );
};

export default LandingPage;

/* ----------------------------- Nav ----------------------------- */
const NAV_ITEMS = [
  { label: "Tính năng", sectionId: "features" },
  { label: "Cách học", sectionId: "how-it-works" },
  { label: "Học viên", sectionId: "testimonials" },
  { label: "Học phí", sectionId: "pricing" },
];

const Nav = () => {
  const navigate = useNavigate();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState("");

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 16);
      const offset = window.scrollY + 180;
      let current = "";
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.sectionId);
        if (el && el.offsetTop <= offset) {
          current = item.sectionId;
        }
      }
      setActiveSection(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = (sectionId) => {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <nav
      className={`sticky top-0 z-30 backdrop-blur-md border-b-2 transition-all duration-300 ${
        scrolled
          ? "bg-white/95 border-[#e0e2f0] shadow-[0_8px_24px_rgba(30,27,75,0.06)]"
          : "bg-white/85 border-[#e6e6ed]"
      }`}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 sm:py-3.5 flex items-center gap-2 sm:gap-6">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="group flex items-center gap-2 sm:gap-2.5 shrink-0"
        >
          <Motion.div
            whileHover={{ rotate: -8, scale: 1.08 }}
            transition={{ type: "spring", stiffness: 400, damping: 18 }}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#a855f7] shadow-[0_3px_0_#4338ca] flex items-center justify-center text-base sm:text-lg"
          >
            📘
          </Motion.div>
          <span
            className="text-lg sm:text-xl font-black text-[#1e1b4b]"
            style={{ fontFamily: "Nunito" }}
          >
            AIELTS
          </span>
        </a>

        <div className="hidden md:flex items-center gap-1 ml-4">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.sectionId;
            return (
              <button
                type="button"
                key={item.sectionId}
                onClick={() => scrollTo(item.sectionId)}
                className={`relative px-3.5 py-2 rounded-xl text-sm font-bold cursor-pointer transition-colors ${
                  isActive
                    ? "text-[#4338ca]"
                    : "text-[#64748b] hover:text-[#1e1b4b]"
                }`}
              >
                {isActive && (
                  <Motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-[#eef2ff]"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#1e1b4b] hover:bg-[#f1f1f6] cursor-pointer transition-colors whitespace-nowrap"
          >
            Đăng nhập
          </button>
          <Motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ y: 2 }}
            transition={{ type: "spring", stiffness: 450, damping: 24 }}
            onClick={() => navigate("/signup")}
            className="bg-[#6366f1] text-white shadow-[0_4px_0_#4338ca] hover:brightness-110 px-3 sm:px-5 py-2 sm:py-2.5 text-[11px] sm:text-sm font-extrabold uppercase tracking-wide rounded-2xl transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="sm:hidden">Học miễn phí</span>
            <span className="hidden sm:inline">Bắt đầu miễn phí</span>
          </Motion.button>
        </div>
      </div>

      {/* Live Scroll Progress Bar */}
      <Motion.div
        style={{ scaleX }}
        className="h-[3px] w-full origin-left bg-gradient-to-r from-[#6366f1] via-[#a855f7] to-[#fb7185]"
      />
    </nav>
  );
};

/* ---------------------- Interactive Hero Demo Card ---------------------- */
const HERO_MODES = [
  { id: "reading", label: "📖 Reading" },
  { id: "writing", label: "✍️ Writing AI" },
  { id: "speaking", label: "🎤 Speaking AI" },
];

const WRITING_BARS = [
  { label: "Task Response", score: 7.5, color: "#6366f1" },
  { label: "Coherence & Cohesion", score: 7.5, color: "#a855f7" },
  { label: "Lexical Resource", score: 7.0, color: "#06b6d4" },
  { label: "Grammar Accuracy", score: 7.5, color: "#10b981" },
];

const WAVE_HEIGHTS = [14, 28, 18, 36, 24, 40, 20, 34, 26, 38, 18, 30, 22, 34, 16];

const HeroInteractivePreview = () => {
  const [mode, setMode] = useState("reading");
  const [autoCycle, setAutoCycle] = useState(true);
  const [selectedChoice, setSelectedChoice] = useState("B");
  const [streakCount, setStreakCount] = useState(12);

  useEffect(() => {
    if (!autoCycle) return undefined;
    const timer = setInterval(() => {
      setMode((prev) => {
        const idx = HERO_MODES.findIndex((m) => m.id === prev);
        return HERO_MODES[(idx + 1) % HERO_MODES.length].id;
      });
    }, 5500);
    return () => clearInterval(timer);
  }, [autoCycle]);

  const handleSelectMode = (nextMode) => {
    setAutoCycle(false);
    setMode(nextMode);
  };

  const handlePickChoice = (choice) => {
    setAutoCycle(false);
    setSelectedChoice(choice);
    if (choice === "B") {
      setStreakCount((c) => (c < 13 ? 13 : c));
    }
  };

  const isCorrect = selectedChoice === "B";

  return (
    <Motion.div
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, delay: 0.18, ease: EASE_SPRING }}
      className="relative"
    >
      {/* Floating XP / Status Pill (top-right) */}
      <Motion.div
        animate={{ y: [0, -7, 0] }}
        transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -top-5 right-2 sm:right-4 z-10 bg-white rounded-2xl border-2 border-[#e6e6ed] shadow-[0_4px_0_#e6e6ed] px-3.5 py-2.5"
      >
        <div className="flex items-center gap-2">
          <Motion.div
            key={mode === "reading" ? selectedChoice : mode}
            initial={{ scale: 0.7, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 450, damping: 18 }}
            className={`w-8 h-8 rounded-xl text-white flex items-center justify-center text-sm font-black ${
              mode === "reading" && !isCorrect ? "bg-[#f59e0b]" : "bg-[#10b981]"
            }`}
          >
            {mode === "reading" ? (isCorrect ? "✓" : "!") : "⚡"}
          </Motion.div>
          <div className="leading-tight">
            <div className="font-extrabold text-[#1e1b4b] text-xs sm:text-sm">
              {mode === "reading"
                ? isCorrect
                  ? "Đúng rồi!"
                  : "Thử lại nhé!"
                : mode === "writing"
                ? "AI Band 7.5"
                : "Pronunciation 8.0"}
            </div>
            <div className="text-[10px] text-[#64748b] font-bold">
              {mode === "reading"
                ? isCorrect
                  ? "+10 XP · Streak +1"
                  : "Gợi ý: đọc đoạn 2"
                : mode === "writing"
                ? "Chấm xong trong 24s"
                : "Phân tích âm vị realtime"}
            </div>
          </div>
        </div>
      </Motion.div>

      {/* Floating Streak Pill (bottom-left) */}
      <Motion.div
        animate={{ y: [0, 6, 0] }}
        transition={{ duration: 4.6, repeat: Infinity, ease: "easeInOut" }}
        className="absolute -bottom-7 left-3 sm:-left-4 z-10 bg-gradient-to-br from-[#fb7185] to-[#f59e0b] rounded-2xl shadow-[0_4px_0_#b45309] px-4 py-2.5 text-white"
      >
        <div className="flex items-center gap-2">
          <Motion.span
            animate={{ scale: [1, 1.18, 1] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
            className="text-2xl leading-none"
          >
            🔥
          </Motion.span>
          <div className="leading-tight">
            <Motion.div
              key={streakCount}
              initial={{ scale: 1.35 }}
              animate={{ scale: 1 }}
              className="text-lg font-black"
            >
              {streakCount}
            </Motion.div>
            <div className="text-[10px] font-bold uppercase tracking-wide opacity-90">
              Day streak
            </div>
          </div>
        </div>
      </Motion.div>

      {/* Main Card Container */}
      <Motion.div
        whileHover={{ y: -3 }}
        transition={{ type: "spring", stiffness: 280, damping: 24 }}
        className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_6px_0_#e6e6ed,0_20px_50px_rgba(99,102,241,0.12)] p-5 sm:p-6 pt-10 pb-14 relative"
      >
        {/* Interactive Mode Switcher Tabs */}
        <div className="flex items-center gap-1.5 bg-[#f1f1f6] p-1 rounded-2xl mb-4">
          {HERO_MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSelectMode(m.id)}
                className={`relative flex-1 py-2 px-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                  active ? "text-[#4338ca]" : "text-[#64748b] hover:text-[#1e1b4b]"
                }`}
              >
                {active && (
                  <Motion.span
                    layoutId="hero-preview-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 30 }}
                    className="absolute inset-0 bg-white rounded-xl shadow-[0_2px_0_#e2e8f0]"
                  />
                )}
                <span className="relative z-10 whitespace-nowrap">{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Animated Preview Content */}
        <div className="min-h-[255px]">
          <AnimatePresence mode="wait">
            {mode === "reading" && (
              <Motion.div
                key="reading"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.28, ease: EASE_SPRING }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#6366f1]">
                      Cambridge IELTS 17
                    </div>
                    <div className="font-extrabold text-[#1e1b4b]">
                      Reading · Test 3
                    </div>
                  </div>
                  <div className="px-3 py-1 rounded-full bg-[#eef2ff] text-[#4338ca] text-xs font-extrabold">
                    ⏱ 18:42
                  </div>
                </div>

                <div className="bg-[#fafafc] rounded-2xl p-3.5 mb-3 text-sm leading-relaxed text-[#1e1b4b] border border-[#f1f1f6]">
                  Tea is one of the world&apos;s most popular{" "}
                  <span className="bg-[#fef3c7] rounded px-1 font-semibold">
                    beverages
                  </span>
                  , popularized widely during the{" "}
                  <span className="bg-[#eef2ff] text-[#4338ca] rounded px-1 font-semibold">
                    Tang Dynasty
                  </span>
                  ...
                </div>

                <div className="space-y-2">
                  {[
                    { key: "B", text: "Tang Dynasty", correct: true },
                    { key: "C", text: "Ming Dynasty", correct: false },
                  ].map((opt) => {
                    const picked = selectedChoice === opt.key;
                    return (
                      <Motion.button
                        key={opt.key}
                        type="button"
                        whileTap={{ scale: 0.985 }}
                        onClick={() => handlePickChoice(opt.key)}
                        className={`w-full text-left flex items-center gap-3 p-3 rounded-2xl border-2 transition-all cursor-pointer ${
                          picked && opt.correct
                            ? "bg-[#eef2ff] border-[#6366f1]"
                            : picked && !opt.correct
                            ? "bg-[#fffbeb] border-[#f59e0b]"
                            : "bg-white border-[#e6e6ed] hover:border-[#c7d2fe]"
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg font-black flex items-center justify-center text-sm shrink-0 ${
                            picked && opt.correct
                              ? "bg-[#6366f1] text-white"
                              : picked && !opt.correct
                              ? "bg-[#f59e0b] text-white"
                              : "bg-[#f1f1f6] text-[#64748b]"
                          }`}
                        >
                          {opt.key}
                        </div>
                        <div
                          className={`text-sm font-semibold ${
                            picked ? "text-[#1e1b4b]" : "text-[#64748b]"
                          }`}
                        >
                          {opt.text}
                        </div>
                        {picked && (
                          <span
                            className={`ml-auto font-black ${
                              opt.correct ? "text-[#10b981]" : "text-[#d97706]"
                            }`}
                          >
                            {opt.correct ? "✓" : "✕"}
                          </span>
                        )}
                      </Motion.button>
                    );
                  })}
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div
                        key={i}
                        className={`w-7 h-7 rounded-md text-xs font-extrabold flex items-center justify-center ${
                          i <= 2
                            ? "bg-[#eef2ff] text-[#4338ca] border-2 border-[#a5b4fc]"
                            : i === 3
                            ? "bg-[#6366f1] text-white"
                            : "bg-white border-2 border-[#e6e6ed] text-[#64748b]"
                        }`}
                      >
                        {i}
                      </div>
                    ))}
                  </div>
                  <span className="text-xs font-bold text-[#6366f1]">
                    Thử bấm đáp án · Q3 / 13
                  </span>
                </div>
              </Motion.div>
            )}

            {mode === "writing" && (
              <Motion.div
                key="writing"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.28, ease: EASE_SPRING }}
                className="space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#a855f7]">
                      Writing Task 2 · AI + Teacher Review
                    </div>
                    <div className="font-extrabold text-[#1e1b4b]">
                      Chấm chi tiết 4 tiêu chí IELTS
                    </div>
                  </div>
                  <div className="px-3 py-1 rounded-xl bg-gradient-to-r from-[#6366f1] to-[#a855f7] text-white text-sm font-black shadow-[0_2px_0_#4338ca]">
                    7.5
                  </div>
                </div>

                <div className="space-y-2.5 bg-[#fafafc] rounded-2xl p-3.5 border border-[#f1f1f6]">
                  {WRITING_BARS.map((bar, idx) => (
                    <div key={bar.label}>
                      <div className="flex items-center justify-between text-xs font-bold mb-1">
                        <span className="text-[#334155]">{bar.label}</span>
                        <span className="font-black text-[#1e1b4b]">
                          {bar.score.toFixed(1)}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#e6e6ed] overflow-hidden">
                        <Motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${(bar.score / 9) * 100}%` }}
                          transition={{
                            duration: 0.7,
                            delay: 0.08 * idx,
                            ease: EASE_SPRING,
                          }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: bar.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl bg-[#eef2ff] border-2 border-[#c7d2fe] p-3 text-xs text-[#312e81]">
                  <span className="font-black">💡 Gợi ý nâng Band C1:</span> Thay{" "}
                  <span className="line-through text-[#dc2626]">
                    very big problem
                  </span>{" "}
                  →{" "}
                  <span className="font-extrabold text-[#047857]">
                    a pressing concern
                  </span>
                </div>
              </Motion.div>
            )}

            {mode === "speaking" && (
              <Motion.div
                key="speaking"
                initial={{ opacity: 0, x: 14 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -14 }}
                transition={{ duration: 0.28, ease: EASE_SPRING }}
                className="space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#ec4899]">
                      Speaking Part 2 · Whisper + Acoustic AI
                    </div>
                    <div className="font-extrabold text-[#1e1b4b]">
                      Describe a memorable journey
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#fdf2f8] text-[#be185d] text-[11px] font-extrabold">
                    <span className="w-2 h-2 rounded-full bg-[#ec4899] animate-pulse" />
                    Live
                  </span>
                </div>

                {/* Animated Audio Equalizer */}
                <div className="bg-gradient-to-r from-[#1e1b4b] to-[#312e81] rounded-2xl p-4 flex items-center justify-center gap-1.5 h-[84px]">
                  {WAVE_HEIGHTS.map((h, i) => (
                    <Motion.span
                      key={i}
                      animate={{
                        scaleY: [0.45, 1, 0.55, 0.9, 0.45],
                      }}
                      transition={{
                        duration: 1.4 + (i % 4) * 0.2,
                        repeat: Infinity,
                        delay: i * 0.06,
                        ease: "easeInOut",
                      }}
                      style={{ height: `${h}px` }}
                      className="w-1.5 rounded-full bg-gradient-to-t from-[#06b6d4] via-[#a855f7] to-[#fb7185] origin-center"
                    />
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-[#f0fdf4] border-2 border-[#bbf7d0] p-3">
                    <div className="text-[10px] font-extrabold uppercase text-[#047857]">
                      Pronunciation
                    </div>
                    <div className="text-xl font-black text-[#1e1b4b]">8.0</div>
                    <div className="text-[11px] text-[#059669] font-semibold">
                      Trọng âm & nối âm rõ
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[#eef2ff] border-2 border-[#c7d2fe] p-3">
                    <div className="text-[10px] font-extrabold uppercase text-[#4338ca]">
                      Fluency
                    </div>
                    <div className="text-xl font-black text-[#1e1b4b]">7.5</div>
                    <div className="text-[11px] text-[#4338ca] font-semibold">
                      138 từ/phút · ít ngập ngừng
                    </div>
                  </div>
                </div>
              </Motion.div>
            )}
          </AnimatePresence>
        </div>
      </Motion.div>
    </Motion.div>
  );
};

/* ---------------------- Wordplay Brand Lockup ---------------------- */
const HeroWordplayLockup = () => {
  const [focusRow, setFocusRow] = useState(0); // 0: AIELTS, 1: Ai cũng có thể học được.
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (hovered) return undefined;
    const timer = setInterval(() => {
      setFocusRow((prev) => (prev === 0 ? 1 : 0));
    }, 3400);
    return () => clearInterval(timer);
  }, [hovered]);

  const isBrandActive = focusRow === 0;
  const isSloganActive = focusRow === 1;

  return (
    <Motion.div
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.08, ease: EASE_SPRING }}
      onMouseLeave={() => setHovered(false)}
      className="mb-8"
    >
      <h1 className="relative" style={{ fontFamily: "Nunito, sans-serif" }}>
        <span className="sr-only">AIELTS — Ai cũng có thể học được.</span>

        {/* Ultra-clean shared-"A" typographic lockup with airy spacing */}
        <div
          aria-hidden="true"
          className="inline-flex items-center gap-2 sm:gap-3.5 select-none max-w-full"
        >
          {/* Clean giant "A" */}
          <span className="text-[5.25rem] sm:text-[6.8rem] lg:text-[7.6rem] font-black leading-[0.82] tracking-tight bg-gradient-to-br from-[#4f46e5] via-[#6366f1] to-[#a855f7] bg-clip-text text-transparent shrink-0">
            A
          </span>

          {/* Two clean, well-spaced lines sharing "A" */}
          <div className="flex flex-col justify-center gap-1.5 sm:gap-2.5 min-w-0">
            {/* Row 1: [A] IELTS */}
            <Motion.span
              onMouseEnter={() => {
                setHovered(true);
                setFocusRow(0);
              }}
              animate={{ opacity: isBrandActive ? 1 : 0.45 }}
              transition={{ duration: 0.4, ease: EASE_SPRING }}
              className="text-[2.45rem] sm:text-[3.25rem] lg:text-[3.75rem] font-black leading-[0.9] tracking-[-0.02em] text-[#1e1b4b] cursor-default"
            >
              IELTS
            </Motion.span>

            {/* Row 2: [A] i cũng có thể học được. */}
            <Motion.span
              onMouseEnter={() => {
                setHovered(true);
                setFocusRow(1);
              }}
              animate={{ opacity: isSloganActive ? 1 : 0.52 }}
              transition={{ duration: 0.4, ease: EASE_SPRING }}
              className={`text-[1.1rem] sm:text-[1.45rem] lg:text-[1.68rem] font-extrabold leading-[1.15] tracking-[-0.015em] cursor-default transition-colors duration-300 ${
                isSloganActive ? "text-[#6366f1]" : "text-[#475569]"
              }`}
            >
              i cũng có thể học được.
            </Motion.span>
          </div>
        </div>
      </h1>

      <Motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.14, ease: EASE_SPRING }}
        className="mt-4 text-sm sm:text-base font-semibold text-[#64748b]"
      >
        Master IELTS tại nhà —{" "}
        <span className="text-[#1e1b4b] font-extrabold">
          không cần ra trung tâm.
        </span>
      </Motion.p>
    </Motion.div>
  );
};

/* ----------------------------- Hero ----------------------------- */
const Hero = () => {
  const navigate = useNavigate();
  const avatars = ["👨", "👩", "🧑", "👨‍🎓", "👩‍🎓"];

  return (
    <section id="top" className="relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-[#eef2ff] via-white to-[#fff1f2]" />

      {/* Gently drifting ambient color blobs */}
      <Motion.div
        animate={{ x: [0, 24, -12, 0], y: [0, -18, 14, 0], scale: [1, 1.08, 0.96, 1] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -top-32 -right-32 w-96 h-96 bg-[#6366f1]/18 rounded-full blur-3xl"
      />
      <Motion.div
        animate={{ x: [0, -20, 16, 0], y: [0, 20, -14, 0], scale: [1, 0.95, 1.07, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -bottom-32 -left-32 w-96 h-96 bg-[#fb7185]/18 rounded-full blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-6 py-16 lg:py-24 grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <Motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: EASE_SPRING }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border-2 border-[#e6e6ed] shadow-[0_2px_0_#e6e6ed] mb-6"
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#6366f1] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#6366f1]" />
            </span>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#6366f1]">
              🎉 Mới ra mắt
            </span>
            <span className="text-xs font-semibold text-[#1e1b4b]">
              AI Speaking với band realtime
            </span>
          </Motion.div>

          <HeroWordplayLockup />

          <Motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.16, ease: EASE_SPRING }}
            className="text-base sm:text-lg text-[#64748b] leading-relaxed mb-8 max-w-xl"
          >
            Luyện 4 kỹ năng với{" "}
            <strong className="text-[#1e1b4b]">đề Cambridge real</strong>, AI chấm
            Writing & Speaking trong 30 giây, từ vựng theo chủ đề và streak để
            giữ động lực hằng ngày.
          </Motion.p>

          <Motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, delay: 0.24, ease: EASE_SPRING }}
            className="flex flex-wrap items-center gap-3 mb-8"
          >
            <StackedButton
              tone="indigo"
              size="lg"
              onClick={() => navigate("/signup")}
            >
              🚀 Học ngay miễn phí
            </StackedButton>
            <StackedButton
              tone="ghost"
              size="lg"
              onClick={() => navigate("/login")}
            >
              Xem demo 2 phút
            </StackedButton>
          </Motion.div>

          <Motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.48, delay: 0.32, ease: EASE_SPRING }}
            className="flex items-center gap-5 text-sm"
          >
            <div className="flex -space-x-2">
              {avatars.map((e, i) => (
                <Motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    type: "spring",
                    stiffness: 400,
                    damping: 20,
                    delay: 0.35 + i * 0.06,
                  }}
                  whileHover={{ y: -4, zIndex: 10 }}
                  className="w-9 h-9 rounded-full bg-gradient-to-br from-[#6366f1] to-[#fb7185] flex items-center justify-center text-sm border-2 border-white shadow-sm"
                >
                  {e}
                </Motion.div>
              ))}
            </div>
            <div>
              <div className="font-extrabold text-[#1e1b4b]">
                12,400+ học viên
              </div>
              <div className="text-xs text-[#64748b]">
                ⭐ 4.9 / 5 từ 2,800 reviews
              </div>
            </div>
          </Motion.div>
        </div>

        {/* Interactive Hero Illustration */}
        <HeroInteractivePreview />
      </div>
    </section>
  );
};

/* --------------------------- Animated Counter --------------------------- */
const AnimatedStatValue = ({ target, decimals = 0, suffix = "" }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return undefined;
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setDisplay(target);
      return undefined;
    }

    let rafId;
    const duration = 1150;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(target * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDisplay(target);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [inView, target]);

  const formatted =
    decimals > 0 ? display.toFixed(decimals) : Math.round(display).toString();

  return (
    <span ref={ref}>
      {formatted}
      {suffix}
    </span>
  );
};

/* --------------------------- Stats strip --------------------------- */
const StatsStrip = () => {
  const stats = [
    { icon: "🎓", target: 12.4, decimals: 1, suffix: "K+", label: "Học viên đang học" },
    { icon: "🏆", target: 7.5, decimals: 1, suffix: "", label: "Band trung bình đạt" },
    { icon: "📚", target: 50, decimals: 0, suffix: "+", label: "Đề Cambridge thật" },
    { icon: "🎯", target: 94, decimals: 0, suffix: "%", label: "Đạt mục tiêu band" },
  ];
  return (
    <section className="relative overflow-hidden bg-gradient-to-r from-[#1e1b4b] via-[#312e81] to-[#4338ca] text-white py-12">
      {/* Drifting ambient glow sweep */}
      <Motion.div
        animate={{ x: ["-30%", "120%"] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute top-0 bottom-0 w-72 bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-12"
      />
      <div className="pointer-events-none absolute inset-0 opacity-25 bg-[radial-gradient(circle_at_20%_50%,#a855f7,transparent_45%),radial-gradient(circle_at_80%_50%,#06b6d4,transparent_45%)]" />

      <div className="relative max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
        {stats.map((s, idx) => (
          <Motion.div
            key={s.label}
            initial={{ opacity: 0, y: 26, scale: 0.9 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={VIEWPORT_REVEAL}
            transition={{ duration: 0.5, delay: idx * 0.09, ease: EASE_SPRING }}
            whileHover={{ y: -4, scale: 1.04 }}
            className="rounded-2xl bg-white/8 backdrop-blur-sm border border-white/12 py-4 px-3"
          >
            <Motion.div
              animate={{ y: [0, -4, 0] }}
              transition={{
                duration: 2.8 + idx * 0.35,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="text-2xl mb-1 inline-block"
            >
              {s.icon}
            </Motion.div>
            <div
              className="text-3xl sm:text-4xl font-black mb-1 tabular-nums"
              style={{ fontFamily: "Nunito" }}
            >
              <AnimatedStatValue
                target={s.target}
                decimals={s.decimals}
                suffix={s.suffix}
              />
            </div>
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-85">
              {s.label}
            </div>
          </Motion.div>
        ))}
      </div>
    </section>
  );
};

/* --------------------------- Features + Marquee --------------------------- */
const SKILL_MARQUEE_TAGS = [
  "📖 Cambridge IELTS 1–19",
  "✍️ AI Writing Band 30s",
  "🎤 Whisper + Acoustic Speaking",
  "👨‍🏫 Giáo viên chấm chi tiết 1-1",
  "🧠 SM-2 Spaced Repetition Vocab",
  "🗓️ Lộ trình AI Study Planner",
  "🔥 Streak & XP mỗi ngày",
  "📄 Import đề PDF OCR thông minh",
];

const Features = () => {
  const features = [
    {
      kind: "reading",
      icon: "📖",
      title: "Reading thật từ Cambridge",
      desc: "50+ test từ Cambridge IELTS 1-19, kèm bản dịch và giải thích từng câu.",
      gradient: "bg-gradient-to-br from-[#6366f1] to-[#a855f7]",
    },
    {
      kind: "listening",
      icon: "🎧",
      title: "Listening 4 sections",
      desc: "Nghe accent đa dạng (UK/US/AU), tốc độ nói thật 1x, không tua được như thi.",
      gradient: "bg-gradient-to-br from-[#06b6d4] to-[#0891b2]",
    },
    {
      kind: "writing",
      icon: "✍️",
      title: "AI chấm Writing",
      desc: "Dự đoán band trong 30 giây + sửa lỗi grammar và gợi ý từ vựng C1.",
      gradient: "bg-gradient-to-br from-[#fb7185] to-[#f59e0b]",
    },
    {
      kind: "speaking",
      icon: "🎤",
      title: "Speaking với AI examiner",
      desc: "Examiner ảo phỏng vấn 3 parts, đánh giá fluency & pronunciation realtime.",
      gradient: "bg-gradient-to-br from-[#a855f7] to-[#ec4899]",
    },
  ];

  return (
    <section id="features" className="relative max-w-7xl mx-auto px-6 py-20">
      <Motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT_REVEAL}
        transition={{ duration: 0.5, ease: EASE_SPRING }}
        className="text-center mb-12"
      >
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eef2ff] text-[11px] font-extrabold uppercase tracking-wider text-[#4338ca] mb-3">
          ✨ Tính năng nổi bật
        </div>
        <h2
          className="text-3xl sm:text-4xl font-black text-[#1e1b4b] mb-3"
          style={{ fontFamily: "Nunito" }}
        >
          Mọi thứ bạn cần để đạt band 7+
        </h2>
        <p className="text-base sm:text-lg text-[#64748b]">
          4 kỹ năng · AI chấm bài · Vocab có hệ thống · Cộng đồng học viên
        </p>
      </Motion.div>

      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
        {features.map((f, idx) => (
          <FeatureCard key={f.title} index={idx} {...f} />
        ))}
      </div>

      {/* Continuous Living IELTS Skill Marquee */}
      <div className="mt-12 relative overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
        <Motion.div
          animate={{ x: ["0%", "-50%"] }}
          transition={{ duration: 26, repeat: Infinity, ease: "linear" }}
          className="flex items-center gap-3 w-max"
        >
          {[...SKILL_MARQUEE_TAGS, ...SKILL_MARQUEE_TAGS].map((tag, i) => (
            <span
              key={i}
              className="px-4 py-2 rounded-2xl bg-white border-2 border-[#e6e6ed] shadow-[0_2px_0_#e6e6ed] text-xs font-extrabold text-[#312e81] whitespace-nowrap"
            >
              {tag}
            </span>
          ))}
        </Motion.div>
      </div>
    </section>
  );
};

/* ------------------------- How it works ------------------------- */
const HowItWorks = () => {
  const [activeStep, setActiveStep] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return undefined;
    const t = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 3);
    }, 3200);
    return () => clearInterval(t);
  }, [paused]);

  const steps = [
    {
      num: "1",
      title: "Test đầu vào",
      desc: "Làm 1 mock test mini để AIELTS biết chính xác band hiện tại của từng kỹ năng.",
      emoji: "🎯",
      status: "Đang phân tích 4 kỹ năng...",
      pillBg: "bg-[#eef2ff] text-[#4338ca]",
    },
    {
      num: "2",
      title: "Lộ trình AI",
      desc: "AI Study Planner tự chia bài tập 4–12 tuần theo band mục tiêu và ngày thi.",
      emoji: "🗺️",
      status: "Đã tạo lộ trình 8 tuần → Band 7.5",
      pillBg: "bg-[#f3e8ff] text-[#7e22ce]",
    },
    {
      num: "3",
      title: "Học hằng ngày",
      desc: "Mỗi ngày 20–30 phút, ôn từ vựng SM-2, giữ streak, tích XP và lên band thật.",
      emoji: "🚀",
      status: "+20 XP · Streak tăng mỗi ngày!",
      pillBg: "bg-[#d1fae5] text-[#047857]",
    },
  ];

  const beamWidth = activeStep === 0 ? "0%" : activeStep === 1 ? "50%" : "100%";

  return (
    <section
      id="how-it-works"
      className="relative bg-white border-y-2 border-[#e6e6ed] py-20 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-6">
        <Motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_REVEAL}
          transition={{ duration: 0.5, ease: EASE_SPRING }}
          className="text-center mb-14"
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eef2ff] text-[11px] font-extrabold uppercase tracking-wider text-[#4338ca] mb-3">
            🎮 3 bước đơn giản
          </div>
          <h2
            className="text-3xl sm:text-4xl font-black text-[#1e1b4b]"
            style={{ fontFamily: "Nunito" }}
          >
            Học IELTS như chơi game
          </h2>
        </Motion.div>

        <div
          className="grid md:grid-cols-3 gap-7 relative"
          onMouseLeave={() => setPaused(false)}
        >
          {/* Animated glowing progress beam linking steps 1 -> 2 -> 3 */}
          <div className="hidden md:block absolute top-14 left-[16%] right-[16%] h-1.5 rounded-full bg-[#eef2ff] overflow-hidden">
            <Motion.div
              animate={{ width: beamWidth }}
              transition={{ duration: 0.65, ease: EASE_SPRING }}
              className="h-full rounded-full bg-gradient-to-r from-[#6366f1] via-[#a855f7] to-[#fb7185]"
            />
          </div>

          {steps.map((s, idx) => {
            const isActive = activeStep === idx;
            return (
              <Motion.div
                key={s.num}
                initial={{ opacity: 0, y: 38, scale: 0.94 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={VIEWPORT_REVEAL}
                transition={{
                  duration: 0.55,
                  delay: idx * 0.14,
                  ease: EASE_SPRING,
                }}
                animate={{
                  y: isActive ? -6 : 0,
                  scale: isActive ? 1.02 : 1,
                }}
                onMouseEnter={() => {
                  setPaused(true);
                  setActiveStep(idx);
                }}
                onClick={() => {
                  setPaused(true);
                  setActiveStep(idx);
                }}
                className={`group relative bg-white rounded-3xl border-2 p-6 transition-colors cursor-pointer ${
                  isActive
                    ? "border-[#6366f1] shadow-[0_8px_0_#c7d2fe,0_18px_36px_rgba(99,102,241,0.16)]"
                    : "border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] hover:border-[#a5b4fc]"
                }`}
              >
                <Motion.div
                  animate={
                    isActive
                      ? { scale: [1, 1.12, 1], rotate: [0, -6, 0] }
                      : { scale: 1, rotate: 0 }
                  }
                  transition={{ duration: 1.8, repeat: isActive ? Infinity : 0 }}
                  className={`absolute -top-4 left-4 w-12 h-12 rounded-2xl text-white flex items-center justify-center text-xl font-black ${
                    isActive
                      ? "bg-gradient-to-br from-[#6366f1] via-[#a855f7] to-[#fb7185] shadow-[0_4px_0_#4338ca]"
                      : "bg-gradient-to-br from-[#6366f1] to-[#a855f7] shadow-[0_3px_0_#4338ca]"
                  }`}
                >
                  {s.num}
                </Motion.div>

                <Motion.div
                  animate={isActive ? { y: [0, -6, 0] } : { y: 0 }}
                  transition={{
                    duration: 2,
                    repeat: isActive ? Infinity : 0,
                    ease: "easeInOut",
                  }}
                  className="text-5xl mt-6 mb-4 inline-block"
                >
                  {s.emoji}
                </Motion.div>
                <h3
                  className="text-xl font-black text-[#1e1b4b] mb-2"
                  style={{ fontFamily: "Nunito" }}
                >
                  {s.title}
                </h3>
                <p className="text-sm text-[#64748b] leading-relaxed mb-4">
                  {s.desc}
                </p>

                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-extrabold ${s.pillBg}`}
                >
                  <span
                    className={`w-2 h-2 rounded-full bg-current ${
                      isActive ? "animate-ping" : "opacity-60"
                    }`}
                  />
                  <span>{s.status}</span>
                </div>
              </Motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

/* -------------------------- Testimonials -------------------------- */
const Testimonials = () => {
  const items = [
    {
      name: "Minh Anh",
      fromBand: "6.0",
      band: "7.5",
      avatar: "👩‍🎓",
      color: "bg-gradient-to-br from-[#6366f1] to-[#a855f7]",
      text: "Mình tự học hoàn toàn ở nhà, 3 tháng từ 6.0 lên 7.5. AI Speaking giúp mình tự tin nói nhiều hơn, không còn ngại.",
    },
    {
      name: "Quang Hưng",
      fromBand: "6.5",
      band: "8.0",
      avatar: "👨‍💼",
      color: "bg-gradient-to-br from-[#06b6d4] to-[#0891b2]",
      text: "Bộ đề Cambridge thật giá quá ổn so với học trung tâm. Giải thích từng câu sai cực kỹ.",
    },
    {
      name: "Lan Phương",
      fromBand: "5.5",
      band: "7.0",
      avatar: "🧕",
      color: "bg-gradient-to-br from-[#fb7185] to-[#f59e0b]",
      text: "Streak là động lực lớn nhất. Mỗi ngày 30 phút, không ngày nào bỏ qua suốt 80 ngày.",
    },
  ];
  return (
    <section
      id="testimonials"
      className="relative max-w-7xl mx-auto px-6 py-20 overflow-hidden"
    >
      {/* Subtle drifting background accent */}
      <Motion.div
        animate={{ x: [0, 20, -10, 0], y: [0, -15, 10, 0] }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute top-10 right-10 w-64 h-64 bg-[#6366f1]/8 rounded-full blur-3xl"
      />

      <Motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT_REVEAL}
        transition={{ duration: 0.5, ease: EASE_SPRING }}
        className="relative text-center mb-12"
      >
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eef2ff] text-[11px] font-extrabold uppercase tracking-wider text-[#4338ca] mb-3">
          💬 Học viên nói gì
        </div>
        <h2
          className="text-3xl sm:text-4xl font-black text-[#1e1b4b]"
          style={{ fontFamily: "Nunito" }}
        >
          Họ đã đạt band như thế
        </h2>
      </Motion.div>

      <div className="relative grid md:grid-cols-3 gap-6 items-stretch">
        {items.map((t, idx) => (
          <Testimonial key={t.name} index={idx} {...t} />
        ))}
      </div>
    </section>
  );
};

/* ----------------------------- Pricing ----------------------------- */
const Pricing = () => {
  const [billing, setBilling] = useState("monthly");
  const isYearly = billing === "yearly";

  const tiers = [
    {
      tier: "Free",
      price: "0₫",
      subPrice: "Miễn phí mãi mãi",
      features: [
        "10 test/tháng",
        "Vocab cơ bản 500 từ",
        "Cộng đồng forum",
        "Streak tracker",
      ],
    },
    {
      tier: "Pro",
      price: isYearly ? "209K" : "299K",
      subPrice: isYearly ? "Tiết kiệm 1.080K / năm" : "Linh hoạt theo tháng",
      badge: "Phổ biến nhất",
      highlight: true,
      features: [
        "Toàn bộ 50+ test Cambridge",
        "AI chấm Writing & Speaking",
        "Vocab 5,000 từ phân band",
        "Lộ trình AI cá nhân hóa",
        "Teacher review 4 bài/tháng",
      ],
    },
    {
      tier: "Premium",
      price: isYearly ? "419K" : "599K",
      subPrice: isYearly ? "Tiết kiệm 2.160K / năm" : "Đầy đủ kèm 1-1",
      features: [
        "Tất cả Pro",
        "Teacher review 16 bài/tháng",
        "Live class 1-1 với giáo viên",
        "Cam kết hoàn tiền nếu không đạt",
      ],
    },
  ];
  return (
    <section
      id="pricing"
      className="bg-white border-y-2 border-[#e6e6ed] py-20 relative overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-6">
        <Motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_REVEAL}
          transition={{ duration: 0.5, ease: EASE_SPRING }}
          className="text-center mb-10"
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eef2ff] text-[11px] font-extrabold uppercase tracking-wider text-[#4338ca] mb-3">
            💎 Học phí minh bạch
          </div>
          <h2
            className="text-3xl sm:text-4xl font-black text-[#1e1b4b]"
            style={{ fontFamily: "Nunito" }}
          >
            Chọn plan phù hợp
          </h2>
          <p className="text-[#64748b] mt-2">
            Hủy bất kỳ lúc nào · 7 ngày dùng thử miễn phí
          </p>

          {/* Interactive Billing Toggle */}
          <div className="mt-6 inline-flex items-center p-1.5 rounded-2xl bg-[#f1f1f6] border-2 border-[#e6e6ed]">
            {[
              { id: "monthly", label: "Theo tháng" },
              { id: "yearly", label: "Theo năm · -30%" },
            ].map((opt) => {
              const active = billing === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBilling(opt.id)}
                  className={`relative px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                    active
                      ? "text-[#4338ca]"
                      : "text-[#64748b] hover:text-[#1e1b4b]"
                  }`}
                >
                  {active && (
                    <Motion.span
                      layoutId="pricing-billing-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 30 }}
                      className="absolute inset-0 bg-white rounded-xl shadow-[0_2px_0_#e2e8f0]"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </Motion.div>

        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto items-start pt-4">
          {tiers.map((p, idx) => (
            <PricingCard key={p.tier} index={idx} {...p} />
          ))}
        </div>
      </div>
    </section>
  );
};

/* --------------------------------- CTA --------------------------------- */
const CTA = () => {
  const navigate = useNavigate();

  const floatingChips = [
    { text: "🔥 Streak 80 ngày", pos: "top-6 left-6", dur: 3.8 },
    { text: "⭐ Band 8.0", pos: "top-8 right-8", dur: 4.3 },
    { text: "✍️ AI chấm 30s", pos: "bottom-7 left-10", dur: 4.7 },
    { text: "🎤 Speaking Live", pos: "bottom-8 right-10", dur: 4.0 },
  ];

  return (
    <section className="relative max-w-5xl mx-auto px-6 py-20">
      <Motion.div
        initial={{ opacity: 0, y: 40, scale: 0.94 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={VIEWPORT_REVEAL}
        transition={{ duration: 0.6, ease: EASE_SPRING }}
        className="relative bg-gradient-to-br from-[#6366f1] via-[#a855f7] to-[#fb7185] rounded-[36px] sm:rounded-[40px] p-8 sm:p-14 text-center text-white overflow-hidden shadow-[0_8px_0_#4338ca,0_24px_60px_rgba(99,102,241,0.32)]"
      >
        <Motion.div
          animate={{ x: [0, 22, -12, 0], y: [0, -16, 12, 0] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute -top-12 -right-12 w-60 h-60 bg-white/18 rounded-full blur-3xl"
        />
        <Motion.div
          animate={{ x: [0, -18, 14, 0], y: [0, 18, -12, 0] }}
          transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute -bottom-12 -left-12 w-60 h-60 bg-white/18 rounded-full blur-3xl"
        />

        {/* Living floating achievement chips on desktop */}
        {floatingChips.map((chip, idx) => (
          <Motion.div
            key={chip.text}
            animate={{ y: [0, idx % 2 === 0 ? -8 : 8, 0] }}
            transition={{
              duration: chip.dur,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className={`hidden md:inline-flex items-center px-3.5 py-1.5 rounded-2xl bg-white/18 backdrop-blur-md border border-white/25 text-xs font-extrabold text-white shadow-sm absolute ${chip.pos}`}
          >
            {chip.text}
          </Motion.div>
        ))}

        <div className="relative">
          <Motion.div
            animate={{ y: [0, -10, 0], rotate: [0, -6, 6, 0] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
            className="text-6xl mb-4 inline-block"
          >
            📘
          </Motion.div>
          <h2
            className="text-3xl sm:text-4xl font-black mb-3"
            style={{ fontFamily: "Nunito" }}
          >
            Sẵn sàng đạt band mơ ước?
          </h2>
          <p className="text-base sm:text-lg opacity-90 mb-8 max-w-xl mx-auto">
            7 ngày dùng thử miễn phí. Không cần thẻ. Hủy bất cứ lúc nào.
          </p>
          <Motion.button
            type="button"
            whileHover={{ y: -3, scale: 1.04 }}
            whileTap={{ y: 2, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 450, damping: 20 }}
            onClick={() => navigate("/signup")}
            className="relative overflow-hidden bg-white text-[#4338ca] px-8 py-4 rounded-2xl font-extrabold uppercase tracking-wide shadow-[0_5px_0_rgba(0,0,0,0.25)] hover:bg-[#eef2ff] transition-colors text-base cursor-pointer"
          >
            <Motion.span
              animate={{ x: ["-140%", "240%"] }}
              transition={{
                duration: 2.8,
                repeat: Infinity,
                repeatDelay: 1.8,
                ease: "easeInOut",
              }}
              className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#6366f1]/25 to-transparent -skew-x-12"
            />
            <span className="relative z-10">🚀 Bắt đầu miễn phí</span>
          </Motion.button>
        </div>
      </Motion.div>
    </section>
  );
};

/* ------------------------------- Footer ------------------------------- */
const Footer = () => {
  const cols = [
    {
      title: "Sản phẩm",
      items: ["Practice tests", "Vocab", "Speaking AI", "Writing AI"],
    },
    {
      title: "Công ty",
      items: ["Giới thiệu", "Blog", "Tuyển dụng", "Liên hệ"],
    },
    {
      title: "Hỗ trợ",
      items: ["Trung tâm trợ giúp", "Cộng đồng", "Điều khoản", "Bảo mật"],
    },
  ];
  return (
    <footer className="bg-[#1e1b4b] text-white py-12">
      <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-4 gap-8">
        <Motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_REVEAL}
          transition={{ duration: 0.45, ease: EASE_SPRING }}
        >
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#a855f7] flex items-center justify-center text-base">
              📘
            </div>
            <span
              className="text-lg font-black"
              style={{ fontFamily: "Nunito" }}
            >
              AIELTS
            </span>
          </div>
          <p className="text-sm opacity-70 leading-relaxed mb-4">
            App học IELTS thông minh nhất Việt Nam.
          </p>
          <Motion.button
            type="button"
            whileHover={{ y: -2 }}
            whileTap={{ y: 1 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors cursor-pointer"
          >
            ↑ Lên đầu trang
          </Motion.button>
        </Motion.div>
        {cols.map((col, idx) => (
          <Motion.div
            key={col.title}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={VIEWPORT_REVEAL}
            transition={{
              duration: 0.45,
              delay: 0.08 * (idx + 1),
              ease: EASE_SPRING,
            }}
          >
            <div className="text-xs font-extrabold uppercase tracking-wider mb-3 opacity-90">
              {col.title}
            </div>
            <ul className="space-y-2 text-sm opacity-75">
              {col.items.map((it) => (
                <li
                  key={it}
                  className="hover:opacity-100 hover:translate-x-1 cursor-pointer transition-all"
                >
                  {it}
                </li>
              ))}
            </ul>
          </Motion.div>
        ))}
      </div>
      <div className="max-w-7xl mx-auto px-6 mt-8 pt-6 border-t border-white/10 text-xs opacity-70 flex flex-wrap gap-2 items-center justify-between">
        <span>© {new Date().getFullYear()} AIELTS. All rights reserved.</span>
        <span className="inline-flex items-center gap-1">
          Made with{" "}
          <Motion.span
            animate={{ scale: [1, 1.28, 1] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
            className="inline-block"
          >
            💜
          </Motion.span>{" "}
          in Vietnam
        </span>
      </div>
    </footer>
  );
};
