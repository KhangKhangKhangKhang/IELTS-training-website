import React, { useState } from "react";
import {
  AlertTriangle,
  CopyX,
  Maximize2,
  Mic,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useExamSecurity } from "./useExamSecurity";

/**
 * Wraps a live IELTS exam screen with:
 * 1. Pre-exam Fullscreen Entry Gate (requests mic permission BEFORE fullscreen
 *    for SPEAKING so browser permission popups don't trigger a false exit).
 * 2. Active copy/cut/paste/contextmenu & selection protection (inputs/textareas stay editable).
 * 3. Blocking 5-second grace warning overlay on 1st exit/tab-switch; immediate
 *    auto-submit on timeout or 2nd violation.
 * Completely transparent when `enabled === false` (e.g., admin preview mode).
 */
const ExamSecurityGate = ({
  skill = "READING",
  enabled = true,
  isSubmitted = false,
  onForceSubmit,
  children,
}) => {
  const [micChecking, setMicChecking] = useState(false);
  const [micError, setMicError] = useState("");

  const {
    hasEnteredExam,
    violationOverlayOpen,
    countdown,
    violationReason,
    forceSubmitting,
    enterFullscreen,
  } = useExamSecurity({
    enabled,
    isSubmitted,
    onForceSubmit,
    maxWarnings: 1,
    graceSeconds: 5,
  });

  if (!enabled) {
    return <>{children}</>;
  }

  const handleStartExam = async () => {
    setMicError("");
    if (skill === "SPEAKING") {
      if (!navigator.mediaDevices?.getUserMedia) {
        setMicError(
          "Trình duyệt không hỗ trợ ghi âm Microphone. Vui lòng dùng Chrome hoặc Edge."
        );
        return;
      }
      try {
        setMicChecking(true);
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
      } catch {
        setMicError(
          "Vui lòng cấp quyền Microphone trước khi vào chế độ toàn màn hình để làm bài Speaking."
        );
        return;
      } finally {
        setMicChecking(false);
      }
    }
    await enterFullscreen();
  };

  if (!hasEnteredExam) {
    return (
      <div className="min-h-[82vh] w-full bg-gradient-to-br from-[#eef2ff] via-[#f8fafc] to-[#f1f5f9] flex items-center justify-center p-4">
        <div className="w-full max-w-lg bg-white rounded-3xl border-2 border-indigo-200/80 shadow-[0_6px_0_#c7d2fe] p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white shadow-[0_4px_0_#3730a3] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600">
                Quy chế phòng thi nghiêm ngặt
              </span>
              <h2
                className="text-xl font-black text-[#1e1b4b] leading-tight"
                style={{ fontFamily: "Nunito, sans-serif" }}
              >
                Bắt đầu bài thi {skill}
              </h2>
            </div>
          </div>

          <div className="space-y-2.5 text-sm text-slate-600">
            <div className="flex items-start gap-3 p-3 rounded-2xl bg-indigo-50/70 border border-indigo-100">
              <Maximize2 className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
              <span>
                Bài thi bắt buộc chạy ở chế độ <strong>Toàn màn hình (Fullscreen)</strong>.
                Nếu bạn thoát toàn màn hình hoặc chuyển tab, hệ thống chỉ cảnh báo 1 lần (5 giây)
                và sẽ <strong>tự động dừng &amp; nộp bài ngay</strong> nếu hết giờ hoặc vi phạm lần 2.
              </span>
            </div>
            <div className="flex items-start gap-3 p-3 rounded-2xl bg-rose-50/70 border border-rose-100">
              <CopyX className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />
              <span>
                Nghiêm cấm mọi hành vi <strong>Copy, Cut, Paste, chuột phải</strong> trong
                suốt thời gian làm bài.
              </span>
            </div>
            {skill === "SPEAKING" && (
              <div className="flex items-start gap-3 p-3 rounded-2xl bg-amber-50/80 border border-amber-200">
                <Mic className="w-4 h-4 text-amber-700 mt-0.5 shrink-0" />
                <span>
                  Hệ thống sẽ kiểm tra quyền <strong>Microphone</strong> ngay trước khi
                  vào toàn màn hình để tránh gián đoạn bài thi Speaking.
                </span>
              </div>
            )}
          </div>

          {micError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {micError}
            </div>
          )}

          <button
            type="button"
            disabled={micChecking}
            onClick={handleStartExam}
            className="w-full py-3.5 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-sm uppercase tracking-wide shadow-[0_4px_0_#3730a3] active:translate-y-[2px] active:shadow-[0_2px_0_#3730a3] transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
            {micChecking
              ? "Đang kiểm tra Microphone..."
              : "Vào chế độ toàn màn hình & Bắt đầu làm bài"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="exam-security-scope select-none [& input]:select-text [& textarea]:select-text">
      <style>{`
        .exam-security-scope { user-select: none; -webkit-user-select: none; }
        .exam-security-scope input,
        .exam-security-scope textarea,
        .exam-security-scope [contenteditable="true"] {
          user-select: text;
          -webkit-user-select: text;
        }
      `}</style>

      {children}

      {/* Blocking grace-period violation modal */}
      {violationOverlayOpen && !isSubmitted && !forceSubmitting && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl border-2 border-rose-300 shadow-2xl p-6 sm:p-7 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center">
              <ShieldAlert className="w-9 h-9" />
            </div>
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-extrabold uppercase tracking-wider">
                <AlertTriangle className="w-3.5 h-3.5" /> Cảnh báo cuối cùng (1/1)
              </div>
              <h3
                className="text-xl font-black text-slate-900 pt-1"
                style={{ fontFamily: "Nunito, sans-serif" }}
              >
                {violationReason || "Bạn đã rời chế độ toàn màn hình"}
              </h3>
              <p className="text-sm text-slate-600">
                Vui lòng quay lại chế độ toàn màn hình ngay. Hệ thống sẽ tự động dừng và nộp bài sau:
              </p>
            </div>

            <div className="text-5xl font-black text-rose-600 tabular-nums">
              {countdown}s
            </div>

            <button
              type="button"
              onClick={enterFullscreen}
              className="w-full py-3.5 px-5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-extrabold text-sm uppercase tracking-wide shadow-[0_4px_0_#9f1239] active:translate-y-[2px] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Maximize2 className="w-4 h-4" />
              Quay lại toàn màn hình ngay
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExamSecurityGate;
