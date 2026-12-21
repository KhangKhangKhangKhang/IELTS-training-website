import { useCallback, useEffect, useRef, useState } from "react";
import { message } from "antd";

const isEditableElement = (el) => {
  if (!el || !(el instanceof HTMLElement)) return false;
  const tag = el.tagName?.toLowerCase();
  if (tag === "input" || tag === "textarea") return true;
  if (el.isContentEditable) return true;
  return false;
};

/**
 * Exam anti-cheating hook:
 * - Enforces fullscreen mode (requires user gesture to enter)
 * - Blocks copy, cut, paste, contextmenu, dragstart, and Ctrl/Cmd+C/V/X/A
 *   while preserving normal typing & caret navigation inside <input>/<textarea>.
 * - On 1st fullscreen exit or tab switch: shows a blocking overlay with a
 *   grace countdown (default 5s) to re-enter fullscreen.
 * - On grace timeout OR 2nd violation: immediately invokes `onForceSubmit(reason)`
 *   (guarded idempotently so it fires at most once).
 */
export function useExamSecurity({
  enabled = true,
  isSubmitted = false,
  onForceSubmit,
  maxWarnings = 1,
  graceSeconds = 5,
}) {
  const [hasEnteredExam, setHasEnteredExam] = useState(!enabled);
  const [isFullscreen, setIsFullscreen] = useState(() =>
    typeof document !== "undefined" ? Boolean(document.fullscreenElement) : false
  );
  const [violationCount, setViolationCount] = useState(0);
  const [violationOverlayOpen, setViolationOverlayOpen] = useState(false);
  const [countdown, setCountdown] = useState(graceSeconds);
  const [violationReason, setViolationReason] = useState("");
  const [forceSubmitting, setForceSubmitting] = useState(false);

  const forceSubmittedRef = useRef(false);
  const intentionalExitRef = useRef(false);
  const onForceSubmitRef = useRef(onForceSubmit);
  const violationCountRef = useRef(0);

  useEffect(() => {
    onForceSubmitRef.current = onForceSubmit;
  }, [onForceSubmit]);

  const triggerForceSubmit = useCallback((reason) => {
    if (forceSubmittedRef.current || isSubmitted) return;
    forceSubmittedRef.current = true;
    setForceSubmitting(true);
    setViolationReason(reason);
    setViolationOverlayOpen(false);
    message.error(
      "Vi phạm quy chế phòng thi (thoát chế độ toàn màn hình / rời trang). Hệ thống đang tự động dừng và nộp bài!",
      5
    );
    try {
      onForceSubmitRef.current?.(reason);
    } catch (err) {
      console.error("[ExamSecurity] Force submit failed:", err);
    }
  }, [isSubmitted]);

  const enterFullscreen = useCallback(async () => {
    if (typeof document === "undefined") return true;
    try {
      intentionalExitRef.current = false;
      if (!document.fullscreenElement && document.documentElement?.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
      setIsFullscreen(true);
      setHasEnteredExam(true);
      setViolationOverlayOpen(false);
      setCountdown(graceSeconds);
      return true;
    } catch (err) {
      console.error("[ExamSecurity] Failed to enter fullscreen:", err);
      message.warning(
        "Trình duyệt không cho phép bật chế độ toàn màn hình. Vui lòng thử bấm lại hoặc dùng Chrome/Edge."
      );
      return false;
    }
  }, [graceSeconds]);

  const exitFullscreenSafely = useCallback(async () => {
    intentionalExitRef.current = true;
    setViolationOverlayOpen(false);
    if (typeof document !== "undefined" && document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        // Ignore if browser already exited fullscreen
      }
    }
  }, []);

  // Automatically release fullscreen cleanly once exam finishes normally
  useEffect(() => {
    if (isSubmitted) {
      exitFullscreenSafely();
    }
  }, [isSubmitted, exitFullscreenSafely]);

  // Cleanup on unmount (reset flag on mount for React 18 StrictMode double-effect)
  useEffect(() => {
    intentionalExitRef.current = false;
    return () => {
      intentionalExitRef.current = true;
      if (typeof document !== "undefined" && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    };
  }, []);

  const recordViolation = useCallback(
    (reason) => {
      if (!enabled || !hasEnteredExam || isSubmitted || intentionalExitRef.current || forceSubmittedRef.current) {
        return;
      }
      const nextCount = violationCountRef.current + 1;
      violationCountRef.current = nextCount;
      setViolationCount(nextCount);
      setViolationReason(reason);

      if (nextCount > maxWarnings) {
        triggerForceSubmit(reason);
      } else {
        setCountdown(graceSeconds);
        setViolationOverlayOpen(true);
      }
    },
    [enabled, hasEnteredExam, isSubmitted, maxWarnings, graceSeconds, triggerForceSubmit]
  );

  // Listen to fullscreenchange & visibilitychange while active
  useEffect(() => {
    if (!enabled || !hasEnteredExam || isSubmitted) return undefined;

    const handleFullscreenChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      if (!fs && !intentionalExitRef.current) {
        recordViolation("Bạn vừa thoát chế độ toàn màn hình");
      } else if (fs) {
        setViolationOverlayOpen(false);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden && !intentionalExitRef.current) {
        recordViolation("Bạn vừa chuyển tab hoặc rời khỏi cửa sổ làm bài");
      }
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [enabled, hasEnteredExam, isSubmitted, recordViolation]);

  // Grace countdown timer while violation overlay is open
  useEffect(() => {
    if (!violationOverlayOpen || isSubmitted || forceSubmittedRef.current) return undefined;
    if (countdown <= 0) {
      triggerForceSubmit("fullscreen_grace_timeout");
      return undefined;
    }
    const id = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [violationOverlayOpen, countdown, isSubmitted, triggerForceSubmit]);

  // Block copy / cut / paste / contextmenu / dragstart / clipboard shortcuts
  useEffect(() => {
    if (!enabled || !hasEnteredExam || isSubmitted) return undefined;

    const blockClipboard = (e) => {
      e.preventDefault();
      message.warning({
        content: "Không được phép sao chép hoặc dán nội dung trong lúc làm bài thi.",
        key: "exam-anti-copy-toast",
        duration: 2,
      });
    };

    const blockContextMenu = (e) => {
      e.preventDefault();
    };

    const blockDrag = (e) => {
      e.preventDefault();
    };

    const handleKeyDown = (e) => {
      const key = (e.key || "").toLowerCase();
      const hasModifier = e.ctrlKey || e.metaKey;
      if (hasModifier && ["c", "v", "x", "a", "p", "s", "u"].includes(key)) {
        // Allow Ctrl/Cmd+A? No — block Ctrl/Cmd+A on non-editable exam text; allow normal typing
        if (key === "a" && isEditableElement(e.target)) {
          return;
        }
        e.preventDefault();
        message.warning({
          content: "Phím tắt sao chép / dán / lưu bị vô hiệu hóa trong phòng thi.",
          key: "exam-anti-copy-toast",
          duration: 2,
        });
      }
    };

    document.addEventListener("copy", blockClipboard, true);
    document.addEventListener("cut", blockClipboard, true);
    document.addEventListener("paste", blockClipboard, true);
    document.addEventListener("contextmenu", blockContextMenu, true);
    document.addEventListener("dragstart", blockDrag, true);
    document.addEventListener("keydown", handleKeyDown, true);

    return () => {
      document.removeEventListener("copy", blockClipboard, true);
      document.removeEventListener("cut", blockClipboard, true);
      document.removeEventListener("paste", blockClipboard, true);
      document.removeEventListener("contextmenu", blockContextMenu, true);
      document.removeEventListener("dragstart", blockDrag, true);
      document.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [enabled, hasEnteredExam, isSubmitted]);

  return {
    hasEnteredExam,
    isFullscreen,
    violationCount,
    violationOverlayOpen,
    countdown,
    violationReason,
    forceSubmitting,
    enterFullscreen,
    exitFullscreenSafely,
  };
}
