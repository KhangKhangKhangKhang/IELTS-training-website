import React, { useEffect, useMemo, useState, useCallback } from "react";
import { X, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { markTourCompleted } from "@/lib/onboardingState";

function getVisibleTarget(selectors) {
  if (typeof document === "undefined") return null;
  const list = Array.isArray(selectors) ? selectors : [selectors];
  for (const selector of list) {
    const el = document.querySelector(selector);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) return el;
  }
  return null;
}

const HomeSpotlightTour = ({ open, onClose, idUser }) => {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState(null);

  const steps = useMemo(
    () => [
      {
        title: "Thanh điều hướng chính của AIELTS",
        description:
          "Truy cập nhanh 6 khu vực cốt lõi: Trang Chủ, Giải Đề 4 kỹ năng, Diễn đàn, Kho Từ Vựng, Ngữ pháp và Lộ trình học AI.",
        selectors: ['[data-tour="nav-links"]'],
        icon: "🧭",
      },
      {
        title: "Hồ sơ năng lực 4 kỹ năng & Điểm số",
        description:
          "Theo dõi tiến độ đánh giá đầu vào (0/4 → 4/4) và độ chính xác của AI Study Planner. Hoàn thành 1 kỹ năng để mở khóa lộ trình ngay.",
        selectors: ['[data-tour="assessment-banner"]', '[data-tour="skills-section"]'],
        icon: "📊",
      },
      {
        title: "Kế hoạch học hôm nay (AI Study Planner)",
        description:
          "Hệ thống tự chia bài tập hàng ngày theo band hiện tại và ngày thi mục tiêu. Bấm trực tiếp vào từng nhiệm vụ để học ngay.",
        selectors: ['[data-tour="today-plan"]'],
        icon: "✅",
      },
      {
        title: "Điểm yếu ngữ pháp & Bài thi gợi ý",
        description:
          "Sau mỗi bài làm, AI tự tổng hợp các lỗi ngữ pháp và dạng câu hỏi hay sai để đề xuất đúng bài cần ôn.",
        selectors: ['[data-tour="weakness-section"]'],
        icon: "🎯",
      },
      {
        title: "Chuỗi ngày học (Streak) & Động lực mỗi ngày",
        description:
          "Giữ nhịp học đều đặn mỗi ngày để tích XP, tăng cấp độ thành viên và không bị đứt chuỗi streak.",
        selectors: ['[data-tour="streak-sidebar"]'],
        icon: "🔥",
      },
      {
        title: "Hồ sơ cá nhân & AI Chatbot 24/7",
        description:
          "Bấm tên của bạn ở góc trên phải để cập nhật hồ sơ, hoặc mở bong bóng AI Chatbot ở góc dưới phải để hỏi đáp IELTS bất cứ lúc nào!",
        selectors: ['[data-tour="nav-profile"]'],
        icon: "🤖",
      },
    ],
    [],
  );

  const handleFinish = useCallback(() => {
    if (idUser) markTourCompleted(idUser);
    setStepIndex(0);
    onClose?.();
  }, [idUser, onClose]);

  const measureCurrentTarget = useCallback(() => {
    const step = steps[stepIndex];
    if (!step) return;
    const el = getVisibleTarget(step.selectors);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    setTargetRect({
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
      bottom: rect.bottom,
      right: rect.right,
    });
  }, [steps, stepIndex]);

  useEffect(() => {
    if (!open) return undefined;
    const step = steps[stepIndex];
    const el = step ? getVisibleTarget(step.selectors) : null;
    if (el) {
      const rect = el.getBoundingClientRect();
      const inView = rect.top >= 80 && rect.bottom <= window.innerHeight - 80;
      if (!inView) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
    const timer = setTimeout(measureCurrentTarget, 180);
    measureCurrentTarget();

    window.addEventListener("resize", measureCurrentTarget);
    window.addEventListener("scroll", measureCurrentTarget, true);
    const onKey = (e) => {
      if (e.key === "Escape") handleFinish();
      else if (e.key === "ArrowRight") {
        if (stepIndex < steps.length - 1) setStepIndex((i) => i + 1);
        else handleFinish();
      } else if (e.key === "ArrowLeft" && stepIndex > 0) {
        setStepIndex((i) => i - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("resize", measureCurrentTarget);
      window.removeEventListener("scroll", measureCurrentTarget, true);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, stepIndex, steps, measureCurrentTarget, handleFinish]);

  if (!open) return null;

  const current = steps[stepIndex] || steps[0];
  const isLast = stepIndex === steps.length - 1;
  const pad = 8;

  // Smart card placement that always stays inside the viewport
  const cardWidth = Math.min(380, (typeof window !== "undefined" ? window.innerWidth : 400) - 32);
  let cardStyle = {
    position: "fixed",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    width: cardWidth,
  };

  if (targetRect && typeof window !== "undefined") {
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const estimatedHeight = 240;
    const spaceBelow = vh - targetRect.bottom;
    const spaceAbove = targetRect.top;

    let top;
    if (spaceBelow >= estimatedHeight + 24) {
      top = targetRect.bottom + pad + 12;
    } else if (spaceAbove >= estimatedHeight + 24) {
      top = Math.max(16, targetRect.top - estimatedHeight - pad - 12);
    } else {
      top = Math.max(16, Math.min(vh - estimatedHeight - 16, vh / 2 - estimatedHeight / 2));
    }

    const centeredLeft = targetRect.left + targetRect.width / 2 - cardWidth / 2;
    const left = Math.max(16, Math.min(vw - cardWidth - 16, centeredLeft));

    cardStyle = {
      position: "fixed",
      top,
      left,
      width: cardWidth,
    };
  }

  return (
    <div className="fixed inset-0 z-[1100]" role="dialog" aria-modal="true" aria-label="Hướng dẫn sử dụng AIELTS">
      {/* Backdrop or Spotlight Cutout */}
      {targetRect ? (
        <div
          className="fixed pointer-events-none rounded-2xl border-2 border-[#818cf8] transition-all duration-300"
          style={{
            top: Math.max(4, targetRect.top - pad),
            left: Math.max(4, targetRect.left - pad),
            width: targetRect.width + pad * 2,
            height: targetRect.height + pad * 2,
            boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.58), 0 0 0 4px rgba(99, 102, 241, 0.35)",
          }}
        />
      ) : (
        <div className="fixed inset-0 bg-slate-900/58 backdrop-blur-[1px]" />
      )}

      {/* Clickable transparent shield to prevent accidental background clicks */}
      <div className="fixed inset-0" onClick={handleFinish} />

      {/* MagicPath Tour Card */}
      <div
        style={cardStyle}
        onClick={(e) => e.stopPropagation()}
        className="z-10 bg-white rounded-3xl border-2 border-[#6366f1] shadow-[0_14px_40px_rgba(30,27,75,0.28)] overflow-hidden text-[#1e1b4b] transition-all duration-300"
      >
        <div className="bg-gradient-to-r from-[#6366f1] via-[#7c3aed] to-[#a855f7] px-5 py-3.5 text-white flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider">
            <Sparkles className="h-4 w-4" />
            <span>
              Hướng dẫn · Bước {stepIndex + 1} / {steps.length}
            </span>
          </div>
          <button
            type="button"
            onClick={handleFinish}
            aria-label="Đóng hướng dẫn"
            className="h-7 w-7 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <div className="flex items-start gap-3">
            <div className="h-11 w-11 rounded-2xl bg-[#eef2ff] border-2 border-[#c7d2fe] flex items-center justify-center text-2xl shrink-0">
              {current.icon}
            </div>
            <div className="min-w-0">
              <h3
                className="font-black text-base text-[#1e1b4b] leading-snug"
                style={{ fontFamily: "Nunito, sans-serif" }}
              >
                {current.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] leading-relaxed mt-1">
                {current.description}
              </p>
            </div>
          </div>

          {/* Step progress dots */}
          <div className="flex items-center gap-1.5 pt-1">
            {steps.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Tới bước ${idx + 1}`}
                onClick={() => setStepIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === stepIndex
                    ? "w-6 bg-[#6366f1]"
                    : idx < stepIndex
                      ? "w-2 bg-[#10b981]"
                      : "w-2 bg-[#e2e8f0]"
                }`}
              />
            ))}
          </div>

          <div className="pt-2 border-t border-[#f1f5f9] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleFinish}
              className="text-xs font-bold text-[#64748b] hover:text-[#1e1b4b] transition"
            >
              Bỏ qua
            </button>

            <div className="flex items-center gap-2">
              {stepIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border-2 border-[#e6e6ed] text-xs font-extrabold text-[#475569] hover:border-[#6366f1] transition"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Trước
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  if (isLast) handleFinish();
                  else setStepIndex((i) => i + 1);
                }}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#6366f1] text-white text-xs font-extrabold uppercase tracking-wide shadow-[0_3px_0_#4338ca] hover:brightness-110 active:translate-y-[1px] transition"
              >
                {isLast ? "Hoàn tất 🎉" : "Tiếp theo"}
                {!isLast && <ChevronRight className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomeSpotlightTour;
