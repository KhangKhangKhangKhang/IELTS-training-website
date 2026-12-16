import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { message } from "antd";
import { CheckCircle2, Clock, Compass, Loader2, Play, Sparkles } from "lucide-react";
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

const AssessmentProgressBanner = ({
  idUser,
  skillStatus,
  loading = false,
  compact = false,
  onStartTour,
}) => {
  const navigate = useNavigate();
  const [starterTests, setStarterTests] = useState(null);
  const [startingSkill, setStartingSkill] = useState(null);

  const progress = useMemo(
    () => getAssessmentProgress(skillStatus),
    [skillStatus],
  );

  useEffect(() => {
    if (loading || progress.isFullyAssessed) return undefined;
    let cancelled = false;
    getAPITest()
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setStarterTests(pickStarterTestsBySkill(list));
      })
      .catch(() => {
        if (!cancelled) setStarterTests({});
      });
    return () => {
      cancelled = true;
    };
  }, [loading, progress.isFullyAssessed]);

  if (loading || progress.isFullyAssessed) return null;

  const handleLaunchSkill = async (skill) => {
    if (!idUser || startingSkill) return;
    const starter = starterTests?.[skill];
    if (!starter?.idTest) {
      navigate("/test");
      return;
    }

    setStartingSkill(skill);
    try {
      dismissOnboarding(idUser);
      const res = await StartTestAPI(idUser, starter.idTest, {});
      const idTestResult = res?.data?.idTestResult;
      if (idTestResult) {
        message.success(`Bắt đầu đánh giá ${ONBOARDING_SKILL_META[skill].label}!`);
        navigate(examAttemptPath(idTestResult));
      } else {
        message.error("Không khởi tạo được bài thi. Chuyển sang kho đề.");
        navigate("/test");
      }
    } catch (err) {
      console.error("Failed to start assessment test:", err);
      message.error("Không thể bắt đầu bài thi lúc này.");
    } finally {
      setStartingSkill(null);
    }
  };

  const statusHeadline =
    progress.assessedCount === 0
      ? "Hoàn thành 1 bài đầu tiên để mở khóa AI Study Planner"
      : `Đã mở khóa lộ trình sơ bộ · Làm nốt ${progress.missingSkills.length} kỹ năng để đạt độ chính xác 100%`;

  return (
    <section
      data-tour="assessment-banner"
      className="relative overflow-hidden bg-white text-[#1e1b4b] [color-scheme:light] rounded-3xl border-2 border-[#c7d2fe] shadow-[0_4px_0_#c7d2fe] p-5 sm:p-6"
    >
      <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 bg-[#6366f1]/15 rounded-full blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-16 w-44 h-44 bg-[#a855f7]/10 rounded-full blur-3xl" />

      <div className="relative space-y-4">
        {/* Header row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#eef2ff] text-[#4338ca] text-[11px] font-extrabold uppercase tracking-wider">
                🎯 Hồ sơ năng lực đầu vào · {progress.assessedCount}/4 kỹ năng
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold ${
                  progress.assessedCount === 0
                    ? "bg-[#fef3c7] text-[#b45309]"
                    : "bg-[#d1fae5] text-[#047857]"
                }`}
              >
                Độ chính xác lộ trình: {progress.accuracyPercent}%
              </span>
            </div>
            <h2
              className="text-lg sm:text-xl font-black text-[#1e1b4b]"
              style={{ fontFamily: "Nunito, sans-serif" }}
            >
              {statusHeadline}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onStartTour && (
              <button
                type="button"
                onClick={onStartTour}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#fafafc] border-2 border-[#e6e6ed] text-xs font-extrabold text-[#4338ca] hover:border-[#6366f1] transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Hướng dẫn (Tour)
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate("/startingPage")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#eef2ff] border-2 border-[#c7d2fe] text-xs font-extrabold text-[#4338ca] hover:bg-[#e0e7ff] transition-all cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              Mở trang khởi động
            </button>
          </div>
        </div>

        {/* 4-segment accuracy progress bar */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-4 gap-2">
            {SKILL_ORDER.map((skill) => {
              const assessed = progress.skills[skill]?.assessed;
              const meta = ONBOARDING_SKILL_META[skill];
              return (
                <div
                  key={skill}
                  className={`h-2.5 rounded-full transition-all duration-300 ${
                    assessed ? meta.bg : "bg-[#e6e6ed]"
                  }`}
                />
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[11px] font-bold text-[#64748b]">
            <span>1/4 mở khóa lộ trình (40%)</span>
            <span>4/4 tối ưu chính xác cả 4 kỹ năng (100%)</span>
          </div>
        </div>

        {/* 4 interactive skill cards */}
        <div
          className={`grid gap-3 ${
            compact ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4" : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4"
          }`}
        >
          {SKILL_ORDER.map((skill) => {
            const meta = ONBOARDING_SKILL_META[skill];
            const state = progress.skills[skill];
            const starter = starterTests?.[skill];
            const isStarting = startingSkill === skill;
            const isRecommendedNext =
              !state.assessed && progress.nextRecommendedSkill === skill;

            if (state.assessed) {
              return (
                <div
                  key={skill}
                  className="flex flex-col justify-between p-3.5 rounded-2xl bg-[#f0fdf4] border-2 border-[#86efac]"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">{meta.icon}</span>
                      <span className="font-extrabold text-sm text-[#1e1b4b]">
                        {meta.label}
                      </span>
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-[#10b981] shrink-0" />
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-bold text-[#047857]">
                      Đã đánh giá
                    </span>
                    <span
                      className="text-lg font-black text-[#047857]"
                      style={{ fontFamily: "Nunito, sans-serif" }}
                    >
                      Band {state.band.toFixed(1)}
                    </span>
                  </div>
                </div>
              );
            }

            return (
              <button
                key={skill}
                type="button"
                disabled={Boolean(startingSkill)}
                onClick={() => handleLaunchSkill(skill)}
                className={`group text-left flex flex-col justify-between p-3.5 rounded-2xl bg-[#fafafc] border-2 transition-all cursor-pointer disabled:opacity-60 ${
                  isRecommendedNext
                    ? `${meta.border} ring-2 ring-[#6366f1]/15 bg-white`
                    : `border-[#e6e6ed] ${meta.hoverBorder} hover:bg-white`
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-8 h-8 rounded-xl ${meta.bg} text-white flex items-center justify-center text-base shadow-[0_2px_0_rgba(0,0,0,0.18)]`}
                      >
                        {meta.icon}
                      </span>
                      <span className="font-extrabold text-sm text-[#1e1b4b]">
                        {meta.label}
                      </span>
                    </div>
                    {isRecommendedNext && (
                      <span className="px-2 py-0.5 rounded-full bg-[#eef2ff] text-[#4338ca] text-[10px] font-extrabold uppercase">
                        Gợi ý
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-[#475569] truncate">
                    {starter?.title || `Đề đánh giá ${meta.label}`}
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[#64748b] mt-1">
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>
                      {starter?.durationMinutes
                        ? `${starter.durationMinutes} phút`
                        : "Chuẩn IELTS"}
                      {starter?.numberQuestion ? ` · ${starter.numberQuestion} câu` : ""}
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between pt-2 border-t border-[#e6e6ed]">
                  <span className={`text-xs font-extrabold ${meta.text}`}>
                    {isStarting ? "Đang mở đề..." : "Làm ngay"}
                  </span>
                  {isStarting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6366f1]" />
                  ) : (
                    <Play className="w-3.5 h-3.5 text-[#6366f1] group-hover:translate-x-0.5 transition-transform" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Bottom quick links */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
          <span className="text-[#64748b]">
            💡 Mỗi kỹ năng hoàn thành sẽ tự động cập nhật biểu đồ & Study Planner.
          </span>
          <div className="flex items-center gap-3">
            {progress.hasAnyAssessment && !compact && (
              <button
                type="button"
                onClick={() => navigate("/study-planner")}
                className="font-extrabold text-[#10b981] hover:underline cursor-pointer"
              >
                🗺️ Mở Lộ trình học →
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate("/test")}
              className="font-extrabold text-[#6366f1] hover:underline cursor-pointer"
            >
              Đổi sang đề khác →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default AssessmentProgressBanner;
