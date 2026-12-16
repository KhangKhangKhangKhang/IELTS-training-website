import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion as Motion } from "framer-motion";
import { message } from "antd";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Loader2,
  Play,
  Sparkles,
  Target,
} from "lucide-react";
import { useAuth } from "@/context/authContext";
import {
  getSkillStatusAPI,
  getTargetScoresAPI,
  updateTargetScoresAPI,
} from "@/services/apiStatistics";
import { getAPITest } from "@/services/apiTest";
import { StartTestAPI } from "@/services/apiDoTest";
import { examAttemptPath } from "@/lib/examAttempt";
import {
  dismissOnboarding,
  getAssessmentProgress,
  ONBOARDING_SKILL_META,
  pickStarterTestsBySkill,
  SKILL_ORDER,
} from "@/lib/onboardingState";

const STEPS = [
  { id: 0, short: "1. Dự án AIELTS", title: "Khám phá AIELTS" },
  { id: 1, short: "2. Hướng dẫn trang", title: "Bản đồ các trang chính" },
  { id: 2, short: "3. Test trình độ", title: "Mục tiêu & Đánh giá 4 kỹ năng" },
];

const PROJECT_PILLARS = [
  {
    icon: "🎯",
    badge: "4 Kỹ năng IELTS",
    title: "Luyện thi & Chấm điểm AI đa mô hình",
    desc: "Reading & Listening chấm tự động tức thì; Writing chấm bằng AI Local GPU theo 4 tiêu chí IELTS; Speaking phân tích phát âm Acoustic + LLM.",
    accent: "bg-[#6366f1]",
    soft: "bg-[#eef2ff] text-[#4338ca]",
  },
  {
    icon: "🗺️",
    badge: "AI Study Planner",
    title: "Lộ trình tự học cá nhân hóa theo ngày",
    desc: "Phân tầng năng lực theo band hiện tại & ngày thi mục tiêu, tự động cân bằng 4 kỹ năng, từ vựng và ngữ pháp mỗi ngày.",
    accent: "bg-[#10b981]",
    soft: "bg-[#d1fae5] text-[#047857]",
  },
  {
    icon: "📚",
    badge: "Từ vựng & Ngữ pháp",
    title: "Ôn tập thông minh SRS, Cloze & Điểm yếu",
    desc: "Lặp lại ngắt quãng (Spaced Repetition), điền từ theo ngữ cảnh, tự tổng hợp lỗi ngữ pháp & dạng câu hỏi bạn hay sai.",
    accent: "bg-[#f59e0b]",
    soft: "bg-[#fef3c7] text-[#b45309]",
  },
  {
    icon: "🤖",
    badge: "Chatbot & Giáo viên 1-1",
    title: "AI Chatbot 24/7 & Giáo viên chấm chi tiết",
    desc: "Hỏi đáp IELTS bất cứ lúc nào qua trợ lý AI RAG, và gửi bài Writing/Speaking để giáo viên chấm chữa trực tiếp.",
    accent: "bg-[#a855f7]",
    soft: "bg-[#faf5ff] text-[#7e22ce]",
  },
];

const PAGE_GUIDE_ITEMS = [
  {
    key: "homepage",
    icon: "🏠",
    name: "Trang Chủ",
    path: "/homepage",
    color: "bg-[#6366f1]",
    soft: "bg-[#eef2ff] text-[#4338ca]",
    summary: "Trung tâm điều khiển toàn bộ tiến trình học IELTS mỗi ngày của bạn.",
    actions: [
      "Xem nhanh band hiện tại của cả 4 kỹ năng & tiến độ đánh giá đầu vào (0/4 → 4/4).",
      "Mở nhiệm vụ học hôm nay, đề thi gợi ý phù hợp trình độ và chuỗi ngày học (Streak).",
      "Theo dõi lỗi ngữ pháp nổi bật và lịch sử bài làm gần nhất.",
    ],
    tip: "Mỗi lần mở app, chỉ cần bắt đầu từ Trang Chủ để biết hôm nay nên học gì trước.",
  },
  {
    key: "test",
    icon: "📝",
    name: "Giải Đề 4 Kỹ Năng",
    path: "/test",
    color: "bg-[#06b6d4]",
    soft: "bg-[#ecfeff] text-[#0e7490]",
    summary: "Kho đề thi mô phỏng giao diện IELTS thật cho Reading, Listening, Writing và Speaking.",
    actions: [
      "Lọc đề theo kỹ năng, có đồng hồ đếm ngược, tự động lưu nháp khi viết và ghi âm từng câu Speaking.",
      "Xem kết quả chi tiết: đối chiếu đáp án, nhận xét AI từng tiêu chí và điểm phát âm.",
      "Gửi bài Writing/Speaking cho giáo viên chấm chữa 1-1 ngay tại màn hình kết quả.",
    ],
    tip: "Bắt đầu với Reading hoặc Listening trước để có band tức thì trong vài phút.",
  },
  {
    key: "planner",
    icon: "🗺️",
    name: "Lộ Trình Học (Study Planner)",
    path: "/study-planner",
    color: "bg-[#10b981]",
    soft: "bg-[#d1fae5] text-[#047857]",
    summary: "Trợ lý lập kế hoạch học tập cá nhân hóa dựa trên band hiện tại, mục tiêu và ngày thi.",
    actions: [
      "Tự tính lộ trình hợp lý theo số phút học mỗi ngày và giai đoạn hiện tại (Foundation → Exam Prep).",
      "Sinh danh sách bài tập theo tuần, tự tick hoàn thành khi bạn nộp đúng kỹ năng.",
      "Tự cập nhật độ ưu tiên khi bạn bổ sung thêm điểm các kỹ năng còn lại (1/4 → 4/4).",
    ],
    tip: "Hoàn thành ít nhất 1 bài test để mở khóa lộ trình sơ bộ, rồi làm đủ 4 kỹ năng để tối ưu 100%.",
  },
  {
    key: "vocab",
    icon: "📚",
    name: "Từ Vựng & Luyện Chủ Đề",
    path: "/vocabulary",
    color: "bg-[#8b5cf6]",
    soft: "bg-[#f5f3ff] text-[#6d28d9]",
    summary: "Học từ mới hàng ngày, lưu kho cá nhân và ôn tập theo thuật toán lặp lại ngắt quãng (SRS).",
    actions: [
      "Học phiên từ vựng hàng ngày (/vocab-daily) bằng Flashcard, Trắc nghiệm và Điền từ.",
      "Luyện bài đọc điền khuyết (Cloze) theo chủ đề thực tế để nhớ từ trong ngữ cảnh.",
      "Dùng AI Suggest gợi ý nghĩa, phát âm và ví dụ chuẩn học thuật khi thêm từ mới.",
    ],
    tip: "Chỉ cần 10 phút ôn từ đến hạn (Due Review) mỗi ngày giúp tăng band Reading & Writing rõ rệt.",
  },
  {
    key: "grammar",
    icon: "📖",
    name: "Ngữ Pháp & Điểm Yếu",
    path: "/grammar",
    color: "bg-[#f59e0b]",
    soft: "bg-[#fef3c7] text-[#b45309]",
    summary: "Hệ thống bài học ngữ pháp IELTS gắn liền với phân tích lỗi thực tế từ bài thi của bạn.",
    actions: [
      "Học lý thuyết ngữ pháp phân theo chuyên mục và làm bài luyện tập ngay bên dưới.",
      "Xem báo cáo Điểm yếu (/weakness): thống kê tỷ lệ đúng từng dạng câu hỏi & lỗi ngữ pháp.",
      "Tập trung vá đúng lỗ hổng thay vì ôn dàn trải.",
    ],
    tip: "Sau khi nộp bài Writing hoặc Reading, mở mục Điểm yếu để xem ngay chủ điểm cần ôn.",
  },
  {
    key: "community",
    icon: "💬",
    name: "Diễn Đàn & AI Chatbot",
    path: "/forum",
    color: "bg-[#fb7185]",
    soft: "bg-[#fff1f2] text-[#be123c]",
    summary: "Cộng đồng trao đổi kinh nghiệm thi IELTS (có kiểm duyệt tự động) kèm trợ lý AI 24/7.",
    actions: [
      "Đặt câu hỏi, chia sẻ tài liệu, bình luận và tương tác cùng cộng đồng học viên.",
      "Mở bong bóng AI Chatbot ở góc dưới bên phải trên mọi trang để hỏi ngữ pháp, từ vựng, cách viết câu.",
      "Theo dõi thông báo kết quả chấm bài ngay tại biểu tượng chuông trên thanh điều hướng.",
    ],
    tip: "Bạn có thể hỏi AI Chatbot giải thích ngay một câu Reading khó hoặc gợi ý dàn ý Writing Task 2.",
  },
];

const TARGET_BAND_OPTIONS = [5.5, 6.0, 6.5, 7.0, 7.5, 8.0];

const StartingPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const idUser = user?.idUser;

  const [step, setStep] = useState(0);
  const [activePageKey, setActivePageKey] = useState("homepage");

  // Step 3 real data
  const [loadingData, setLoadingData] = useState(true);
  const [skillStatus, setSkillStatus] = useState(null);
  const [starterTests, setStarterTests] = useState({});
  const [selectedSkill, setSelectedSkill] = useState("READING");
  const [targetBand, setTargetBand] = useState(6.5);
  const [targetExamDate, setTargetExamDate] = useState("");
  const [starting, setStarting] = useState(false);

  const progress = useMemo(
    () => getAssessmentProgress(skillStatus),
    [skillStatus],
  );

  useEffect(() => {
    if (!idUser) {
      setLoadingData(false);
      return undefined;
    }
    let cancelled = false;
    setLoadingData(true);

    Promise.allSettled([
      getSkillStatusAPI(idUser),
      getAPITest(),
      getTargetScoresAPI(idUser),
    ]).then(([rStatus, rTests, rTarget]) => {
      if (cancelled) return;

      if (rStatus.status === "fulfilled") {
        const statusData = rStatus.value?.data ?? rStatus.value;
        setSkillStatus(statusData);
        const computed = getAssessmentProgress(statusData);
        setSelectedSkill(computed.nextRecommendedSkill);
      }

      if (rTests.status === "fulfilled") {
        const raw = rTests.value?.data ?? rTests.value;
        setStarterTests(pickStarterTestsBySkill(Array.isArray(raw) ? raw : []));
      }

      if (rTarget.status === "fulfilled") {
        const t = rTarget.value?.data ?? rTarget.value;
        if (t?.targetBandScore != null && Number(t.targetBandScore) > 0) {
          setTargetBand(Number(t.targetBandScore));
        }
        if (t?.targetExamDate) {
          const parsed = new Date(t.targetExamDate);
          if (!Number.isNaN(parsed.getTime())) {
            setTargetExamDate(parsed.toISOString().slice(0, 10));
          }
        }
      }

      setLoadingData(false);
    });

    return () => {
      cancelled = true;
    };
  }, [idUser]);

  const handleSkipToHome = () => {
    dismissOnboarding(idUser);
    navigate("/homepage", { replace: true });
  };

  const handleBrowseAllTests = () => {
    dismissOnboarding(idUser);
    navigate("/test");
  };

  const handleStartSelectedTest = async () => {
    if (!idUser || starting) return;
    setStarting(true);

    try {
      // Save target band / exam date if user configured them (non-blocking)
      const targetPayload = {};
      if (targetBand) targetPayload.targetBandScore = Number(targetBand);
      if (targetExamDate) targetPayload.targetExamDate = targetExamDate;
      if (Object.keys(targetPayload).length > 0) {
        await updateTargetScoresAPI(idUser, targetPayload).catch(() => null);
      }

      dismissOnboarding(idUser);

      const starter = starterTests?.[selectedSkill];
      if (!starter?.idTest) {
        navigate("/test");
        return;
      }

      const res = await StartTestAPI(idUser, starter.idTest, {});
      const idTestResult = res?.data?.idTestResult;
      if (idTestResult) {
        message.success(
          `Bắt đầu bài đánh giá ${ONBOARDING_SKILL_META[selectedSkill].label}!`,
        );
        navigate(examAttemptPath(idTestResult));
      } else {
        message.error("Không khởi tạo được bài thi. Chuyển sang kho đề.");
        navigate("/test");
      }
    } catch (err) {
      console.error("StartingPage launch failed:", err);
      message.error("Không thể bắt đầu bài thi lúc này. Bạn có thể chọn đề ở kho đề.");
    } finally {
      setStarting(false);
    }
  };

  const activeGuide =
    PAGE_GUIDE_ITEMS.find((p) => p.key === activePageKey) || PAGE_GUIDE_ITEMS[0];
  const selectedStarter = starterTests?.[selectedSkill];
  const greetingName = user?.nameUser?.trim() || "bạn";

  return (
    <div className="min-h-screen w-full bg-[#fafafc] text-[#1e1b4b] [color-scheme:light] relative overflow-x-hidden">
      {/* Ambient soft background glows */}
      <div className="pointer-events-none fixed -top-32 -right-32 w-96 h-96 bg-[#6366f1]/15 rounded-full blur-3xl" />
      <div className="pointer-events-none fixed -bottom-32 -left-32 w-96 h-96 bg-[#fb7185]/15 rounded-full blur-3xl" />

      {/* Sticky Top Header & Stepper */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b-2 border-[#e6e6ed]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#a855f7] shadow-[0_3px_0_#4338ca] flex items-center justify-center text-lg">
              📘
            </div>
            <div>
              <div
                className="text-base font-black text-[#1e1b4b] leading-none"
                style={{ fontFamily: "Nunito, sans-serif" }}
              >
                AIELTS
              </div>
              <div className="text-[11px] font-bold text-[#64748b] mt-0.5">
                Khởi động học viên mới
              </div>
            </div>
          </div>

          {/* Interactive 3-step pills */}
          <nav
            aria-label="Các bước khởi động"
            className="flex items-center gap-1 bg-[#f1f1f6] p-1 rounded-2xl border border-[#e6e6ed]"
          >
            {STEPS.map((s) => {
              const isCurrent = step === s.id;
              const isPast = step > s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                    isCurrent
                      ? "bg-[#6366f1] text-white shadow-[0_3px_0_#4338ca]"
                      : isPast
                        ? "bg-white text-[#10b981] shadow-xs"
                        : "text-[#64748b] hover:text-[#1e1b4b]"
                  }`}
                >
                  {s.short}
                </button>
              );
            })}
          </nav>

          {/* Skip action */}
          <button
            type="button"
            onClick={handleSkipToHome}
            className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-[#64748b] hover:text-[#1e1b4b] hover:bg-[#f1f1f6] transition-all cursor-pointer"
          >
            Để sau, vào trang chủ →
          </button>
        </div>

        {/* Thin progress bar */}
        <div className="h-1 w-full bg-[#e6e6ed]">
          <div
            className="h-full bg-gradient-to-r from-[#6366f1] via-[#a855f7] to-[#fb7185] transition-all duration-300"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </header>

      {/* Main Step Content */}
      <main className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 py-7 sm:py-10">
        <AnimatePresence mode="wait">
          {step === 0 && (
            <Motion.div
              key="step-0"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              {/* Hero Card */}
              <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#6366f1] via-[#8b5cf6] to-[#ec4899] p-6 sm:p-8 text-white shadow-[0_6px_0_#4338ca]">
                <div className="pointer-events-none absolute -top-16 -right-16 w-64 h-64 bg-white/15 rounded-full blur-3xl" />
                <div className="pointer-events-none absolute -bottom-16 -left-16 w-56 h-56 bg-white/10 rounded-full blur-3xl" />

                <div className="relative grid lg:grid-cols-[1.25fr_0.95fr] gap-6 items-center">
                  <div className="space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/20 backdrop-blur-sm text-xs font-extrabold uppercase tracking-wider">
                      <Sparkles className="w-3.5 h-3.5" />
                      Chào mừng {greetingName} đến với AIELTS
                    </div>
                    <h1
                      className="text-3xl sm:text-4xl font-black leading-tight"
                      style={{ fontFamily: "Nunito, sans-serif" }}
                    >
                      Nền tảng luyện thi IELTS 4 kỹ năng cá nhân hóa bằng AI
                    </h1>
                    <p className="text-white/90 text-sm sm:text-base leading-relaxed">
                      Thay vì học dàn trải, AIELTS đo đúng năng lực hiện tại của bạn qua 4 kỹ năng,
                      phát hiện điểm yếu từng dạng bài và tự sinh lộ trình học hàng ngày sát mục tiêu band.
                    </p>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <span className="px-3 py-1.5 rounded-xl bg-white/20 text-xs font-extrabold">
                        ⚡ Chấm AI 4 tiêu chí
                      </span>
                      <span className="px-3 py-1.5 rounded-xl bg-white/20 text-xs font-extrabold">
                        🗺️ Lộ trình tự điều chỉnh
                      </span>
                      <span className="px-3 py-1.5 rounded-xl bg-white/20 text-xs font-extrabold">
                        👨‍🏫 Giáo viên chấm 1-1
                      </span>
                    </div>
                  </div>

                  {/* Visual preview card */}
                  <div className="bg-white/95 text-[#1e1b4b] rounded-3xl p-5 shadow-xl border-2 border-white/60 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#6366f1]">
                        Hồ sơ mục tiêu của bạn
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#d1fae5] text-[#047857] text-[11px] font-extrabold">
                        4 Kỹ năng
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {SKILL_ORDER.map((skill) => {
                        const meta = ONBOARDING_SKILL_META[skill];
                        const state = progress.skills[skill];
                        return (
                          <div
                            key={skill}
                            className="p-2.5 rounded-2xl bg-[#fafafc] border border-[#e6e6ed] flex items-center gap-2.5"
                          >
                            <div
                              className={`w-9 h-9 rounded-xl ${meta.bg} text-white flex items-center justify-center text-base shrink-0`}
                            >
                              {meta.icon}
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-[#1e1b4b]">
                                {meta.label}
                              </div>
                              <div className="text-[11px] font-bold text-[#64748b] truncate">
                                {state?.assessed
                                  ? `Band ${state.band.toFixed(1)}`
                                  : "Chờ đánh giá"}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="p-3 rounded-2xl bg-[#eef2ff] border border-[#c7d2fe] text-xs font-bold text-[#4338ca] flex items-center gap-2">
                      <span>🦉</span>
                      <span>
                        Chỉ mất 1 bài đầu tiên để mở khóa AI Study Planner ngay!
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Bento 4 Pillars */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <h2
                    className="text-xl font-black text-[#1e1b4b]"
                    style={{ fontFamily: "Nunito, sans-serif" }}
                  >
                    AIELTS giúp bạn học hiệu quả như thế nào?
                  </h2>
                  <span className="text-xs font-extrabold text-[#64748b]">
                    4 trụ cột chính
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {PROJECT_PILLARS.map((pillar) => (
                    <div
                      key={pillar.title}
                      className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_4px_0_#e6e6ed] p-5 hover:-translate-y-0.5 hover:border-[#c7d2fe] transition-all"
                    >
                      <div className="flex items-start gap-3.5">
                        <div
                          className={`w-12 h-12 rounded-2xl ${pillar.accent} text-white shadow-[0_3px_0_rgba(0,0,0,0.16)] flex items-center justify-center text-2xl shrink-0`}
                        >
                          {pillar.icon}
                        </div>
                        <div className="space-y-1.5">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${pillar.soft}`}
                          >
                            {pillar.badge}
                          </span>
                          <h3
                            className="text-base font-black text-[#1e1b4b]"
                            style={{ fontFamily: "Nunito, sans-serif" }}
                          >
                            {pillar.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-[#64748b] leading-relaxed">
                            {pillar.desc}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Footer Actions */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs sm:text-sm font-extrabold text-[#6366f1] hover:underline cursor-pointer"
                >
                  Tôi đã quen hệ thống — đi thẳng tới bước Test trình độ →
                </button>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#6366f1] text-white font-extrabold text-sm uppercase tracking-wide shadow-[0_5px_0_#4338ca] hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_#4338ca] transition-all cursor-pointer"
                >
                  Xem hướng dẫn các trang
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </Motion.div>
          )}

          {step === 1 && (
            <Motion.div
              key="step-1"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#eef2ff] text-[#4338ca] text-xs font-extrabold uppercase tracking-wider">
                  <Compass className="w-3.5 h-3.5" />
                  Bản đồ ứng dụng
                </span>
                <h1
                  className="text-2xl sm:text-3xl font-black text-[#1e1b4b]"
                  style={{ fontFamily: "Nunito, sans-serif" }}
                >
                  Mỗi trang trên AIELTS dùng để làm gì?
                </h1>
                <p className="text-sm text-[#64748b]">
                  Bấm vào từng trang bên trái để xem nhanh công dụng & mẹo sử dụng. Khi vào Trang Chủ bạn cũng sẽ có{" "}
                  <strong className="text-[#4338ca]">Spotlight Tour</strong> chỉ trực tiếp từng nút.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[0.95fr_1.25fr] gap-5 items-start">
                {/* Left selector list */}
                <div className="space-y-2.5">
                  {PAGE_GUIDE_ITEMS.map((item) => {
                    const selected = item.key === activeGuide.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setActivePageKey(item.key)}
                        className={`w-full text-left flex items-center gap-3.5 p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                          selected
                            ? "bg-white border-[#6366f1] shadow-[0_4px_0_#c7d2fe] -translate-y-0.5"
                            : "bg-white/80 border-[#e6e6ed] hover:border-[#c7d2fe] hover:bg-white"
                        }`}
                      >
                        <div
                          className={`w-11 h-11 rounded-2xl ${item.color} text-white shadow-[0_3px_0_rgba(0,0,0,0.16)] flex items-center justify-center text-xl shrink-0`}
                        >
                          {item.icon}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-extrabold text-sm text-[#1e1b4b]">
                            {item.name}
                          </div>
                          <div className="text-xs font-bold text-[#64748b] truncate">
                            {item.path}
                          </div>
                        </div>
                        <ArrowRight
                          className={`w-4 h-4 shrink-0 transition-transform ${
                            selected
                              ? "text-[#6366f1] translate-x-0.5"
                              : "text-[#94a3b8]"
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>

                {/* Right animated detail card */}
                <AnimatePresence mode="wait">
                  <Motion.div
                    key={activeGuide.key}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                    className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_4px_0_#e6e6ed] p-6 space-y-5"
                  >
                    <div className="flex items-start gap-4">
                      <div
                        className={`w-14 h-14 rounded-2xl ${activeGuide.color} text-white shadow-[0_4px_0_rgba(0,0,0,0.18)] flex items-center justify-center text-3xl shrink-0`}
                      >
                        {activeGuide.icon}
                      </div>
                      <div>
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${activeGuide.soft}`}
                        >
                          {activeGuide.path}
                        </span>
                        <h2
                          className="text-2xl font-black text-[#1e1b4b] mt-1"
                          style={{ fontFamily: "Nunito, sans-serif" }}
                        >
                          {activeGuide.name}
                        </h2>
                        <p className="text-sm text-[#64748b] mt-1">
                          {activeGuide.summary}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-[#64748b]">
                        Bạn có thể làm gì tại đây?
                      </div>
                      {activeGuide.actions.map((act) => (
                        <div
                          key={act}
                          className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#fafafc] border border-[#e6e6ed] text-sm text-[#1e1b4b]"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#10b981] shrink-0 mt-0.5" />
                          <span>{act}</span>
                        </div>
                      ))}
                    </div>

                    <div className="p-4 rounded-2xl bg-[#eef2ff] border-2 border-[#c7d2fe] flex items-start gap-3">
                      <span className="text-xl shrink-0">💡</span>
                      <div>
                        <div className="text-xs font-extrabold uppercase tracking-wider text-[#4338ca]">
                          Mẹo dùng hiệu quả
                        </div>
                        <p className="text-xs sm:text-sm text-[#1e1b4b] mt-0.5 leading-relaxed">
                          {activeGuide.tip}
                        </p>
                      </div>
                    </div>

                    {/* Closed-loop learning workflow */}
                    <div className="pt-2 border-t border-[#e6e6ed]">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748b] mb-2">
                        Quy trình tăng band khép kín trên AIELTS
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="p-2.5 rounded-xl bg-[#fafafc] border border-[#e6e6ed]">
                          <div className="text-base">1️⃣</div>
                          <div className="text-[11px] font-extrabold text-[#1e1b4b] mt-0.5">
                            Đánh giá 4 kỹ năng
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#fafafc] border border-[#e6e6ed]">
                          <div className="text-base">2️⃣</div>
                          <div className="text-[11px] font-extrabold text-[#1e1b4b] mt-0.5">
                            AI chỉ rõ điểm yếu
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#fafafc] border border-[#e6e6ed]">
                          <div className="text-base">3️⃣</div>
                          <div className="text-[11px] font-extrabold text-[#1e1b4b] mt-0.5">
                            Học theo lộ trình ngày
                          </div>
                        </div>
                      </div>
                    </div>
                  </Motion.div>
                </AnimatePresence>
              </div>

              {/* Footer Actions */}
              <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white border-2 border-[#e6e6ed] text-sm font-extrabold text-[#475569] shadow-[0_3px_0_#e6e6ed] hover:border-[#cbd5e1] transition-all cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Quay lại
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-[#6366f1] text-white font-extrabold text-sm uppercase tracking-wide shadow-[0_5px_0_#4338ca] hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_#4338ca] transition-all cursor-pointer"
                >
                  Tiếp tục: Chọn bài test trình độ
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </Motion.div>
          )}

          {step === 2 && (
            <Motion.div
              key="step-2"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              {/* Progressive Accuracy Header Card */}
              <section className="bg-white rounded-3xl border-2 border-[#c7d2fe] shadow-[0_4px_0_#c7d2fe] p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#eef2ff] text-[#4338ca] text-[11px] font-extrabold uppercase tracking-wider">
                        <Target className="w-3.5 h-3.5" />
                        Đánh giá trình độ đầu vào · {progress.assessedCount}/4 kỹ năng
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                          progress.assessedCount === 0
                            ? "bg-[#fef3c7] text-[#b45309]"
                            : "bg-[#d1fae5] text-[#047857]"
                        }`}
                      >
                        Độ chính xác lộ trình: {progress.accuracyPercent}%
                      </span>
                    </div>
                    <h1
                      className="text-2xl sm:text-3xl font-black text-[#1e1b4b]"
                      style={{ fontFamily: "Nunito, sans-serif" }}
                    >
                      Chọn mục tiêu & bắt đầu bài test đầu tiên
                    </h1>
                    <p className="text-sm text-[#64748b] mt-1">
                      Chỉ cần xong <strong className="text-[#1e1b4b]">1 kỹ năng đầu tiên</strong> là mở khóa ngay AI Study Planner (40%), sau đó hoàn thiện đủ <strong className="text-[#1e1b4b]">4/4 kỹ năng</strong> ngay từ Trang Chủ để đạt độ chính xác 100%.
                    </p>
                  </div>
                </div>

                {/* 4-segment bar */}
                <div className="grid grid-cols-4 gap-2">
                  {SKILL_ORDER.map((skill) => {
                    const assessed = progress.skills[skill]?.assessed;
                    const meta = ONBOARDING_SKILL_META[skill];
                    return (
                      <div key={skill} className="space-y-1">
                        <div
                          className={`h-2.5 rounded-full transition-all ${
                            assessed ? meta.bg : "bg-[#e6e6ed]"
                          }`}
                        />
                        <div className="text-[10px] font-extrabold text-[#64748b] flex items-center justify-between">
                          <span>{meta.label}</span>
                          <span>
                            {assessed
                              ? `✓ ${progress.skills[skill].band.toFixed(1)}`
                              : "Chưa làm"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Quick Goal Selection */}
              <section className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_4px_0_#e6e6ed] p-5 sm:p-6">
                <div className="grid grid-cols-1 md:grid-cols-[1.3fr_0.9fr] gap-5 items-end">
                  <div>
                    <label className="block text-xs font-extrabold uppercase tracking-wider text-[#64748b] mb-2">
                      1. Band điểm mục tiêu của bạn (tùy chọn)
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {TARGET_BAND_OPTIONS.map((b) => {
                        const active = Number(targetBand) === b;
                        return (
                          <button
                            key={b}
                            type="button"
                            onClick={() => setTargetBand(b)}
                            className={`px-4 py-2 rounded-xl text-sm font-black border-2 transition-all cursor-pointer ${
                              active
                                ? "bg-[#6366f1] text-white border-[#4338ca] shadow-[0_3px_0_#4338ca]"
                                : "bg-[#fafafc] text-[#1e1b4b] border-[#e6e6ed] hover:border-[#6366f1]"
                            }`}
                          >
                            {b.toFixed(1)}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="onboarding-exam-date"
                      className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#64748b] mb-2"
                    >
                      <Calendar className="w-3.5 h-3.5 text-[#6366f1]" />
                      Ngày dự kiến thi (tùy chọn)
                    </label>
                    <input
                      id="onboarding-exam-date"
                      type="date"
                      value={targetExamDate}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(e) => setTargetExamDate(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#fafafc] text-[#1e1b4b] border-2 border-[#e6e6ed] text-sm font-bold focus:bg-white focus:outline-none focus:border-[#6366f1]"
                    />
                  </div>
                </div>
              </section>

              {/* 4-Skill Diagnostic Selector */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2
                    className="text-lg font-black text-[#1e1b4b]"
                    style={{ fontFamily: "Nunito, sans-serif" }}
                  >
                    2. Chọn kỹ năng bạn muốn test ngay bây giờ
                  </h2>
                  <button
                    type="button"
                    onClick={handleBrowseAllTests}
                    className="text-xs font-extrabold text-[#6366f1] hover:underline cursor-pointer"
                  >
                    Hoặc tự chọn đề khác trong kho đề (/test) →
                  </button>
                </div>

                {loadingData ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="h-36 rounded-3xl bg-white border-2 border-[#e6e6ed] animate-pulse"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {SKILL_ORDER.map((skill) => {
                      const meta = ONBOARDING_SKILL_META[skill];
                      const state = progress.skills[skill];
                      const starter = starterTests?.[skill];
                      const isSelected = selectedSkill === skill;

                      return (
                        <button
                          key={skill}
                          type="button"
                          onClick={() => setSelectedSkill(skill)}
                          className={`text-left p-5 rounded-3xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                            isSelected
                              ? "bg-white border-[#6366f1] shadow-[0_5px_0_#c7d2fe] ring-4 ring-[#6366f1]/15 -translate-y-0.5"
                              : "bg-white border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] hover:border-[#c7d2fe]"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-12 h-12 rounded-2xl ${meta.bg} text-white shadow-[0_3px_0_rgba(0,0,0,0.16)] flex items-center justify-center text-2xl shrink-0`}
                              >
                                {meta.icon}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span
                                    className="text-lg font-black text-[#1e1b4b]"
                                    style={{ fontFamily: "Nunito, sans-serif" }}
                                  >
                                    {meta.label}
                                  </span>
                                  <span className="text-xs font-bold text-[#64748b]">
                                    ({meta.viLabel})
                                  </span>
                                </div>
                                <div className="text-xs font-bold text-[#64748b]">
                                  {meta.hint}
                                </div>
                              </div>
                            </div>

                            {state?.assessed ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#d1fae5] text-[#047857] text-[11px] font-extrabold shrink-0">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Band {state.band.toFixed(1)}
                              </span>
                            ) : skill === progress.nextRecommendedSkill ? (
                              <span className="px-2.5 py-1 rounded-full bg-[#eef2ff] text-[#4338ca] text-[10px] font-extrabold uppercase shrink-0">
                                Khuyên bắt đầu
                              </span>
                            ) : null}
                          </div>

                          <div className="p-3 rounded-2xl bg-[#fafafc] border border-[#e6e6ed] flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-[#1e1b4b] truncate">
                                {starter?.title || `Đề mẫu ${meta.label}`}
                              </div>
                              <div className="flex items-center gap-2 text-[11px] font-bold text-[#64748b] mt-0.5">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {starter?.durationMinutes
                                    ? `${starter.durationMinutes} phút`
                                    : "Chuẩn IELTS"}
                                </span>
                                {starter?.numberQuestion ? (
                                  <span>· {starter.numberQuestion} câu/task</span>
                                ) : null}
                              </div>
                            </div>
                            <span
                              className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? "border-[#6366f1] bg-[#6366f1]"
                                  : "border-[#cbd5e1] bg-white"
                              }`}
                            >
                              {isSelected && (
                                <span className="w-2 h-2 rounded-full bg-white" />
                              )}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Final CTA Footer */}
              <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  disabled={starting}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white border-2 border-[#e6e6ed] text-sm font-extrabold text-[#475569] shadow-[0_3px_0_#e6e6ed] hover:border-[#cbd5e1] transition-all cursor-pointer disabled:opacity-60"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Quay lại
                </button>

                <div className="w-full sm:w-auto flex flex-col sm:flex-row items-center gap-3">
                  <button
                    type="button"
                    onClick={handleSkipToHome}
                    disabled={starting}
                    className="w-full sm:w-auto px-5 py-3.5 rounded-2xl bg-white border-2 border-[#e6e6ed] text-sm font-extrabold text-[#475569] hover:bg-[#f1f1f6] transition-all cursor-pointer disabled:opacity-60"
                  >
                    Để sau, vào trang chủ
                  </button>
                  <button
                    type="button"
                    onClick={handleStartSelectedTest}
                    disabled={starting || loadingData}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-[#10b981] text-white font-extrabold text-sm uppercase tracking-wide shadow-[0_5px_0_#047857] hover:brightness-105 active:translate-y-[2px] active:shadow-[0_2px_0_#047857] transition-all cursor-pointer disabled:opacity-60"
                  >
                    {starting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Đang khởi tạo đề...
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        Bắt đầu test {ONBOARDING_SKILL_META[selectedSkill].label}
                        {selectedStarter?.durationMinutes
                          ? ` (${selectedStarter.durationMinutes}p)`
                          : ""}
                      </>
                    )}
                  </button>
                </div>
              </div>
            </Motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

export default StartingPage;
