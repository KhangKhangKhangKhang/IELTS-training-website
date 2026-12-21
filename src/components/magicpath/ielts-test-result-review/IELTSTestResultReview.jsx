import React, { useState, useMemo, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  Check,
  Clock,
  FileText,
  GraduationCap,
  Sparkles,
} from "lucide-react";
import { Card, PillButton, ScoreRing } from "./resultUI";
import {
  CriteriaList,
  CriteriaOverviewGrid,
  Corrections,
  BreakdownCard,
  ObjectiveAnswerList,
  bandTone,
} from "./resultSections";
import { getTestResultAndAnswersAPI } from "@/services/apiDoTest";
import {
  requestTeacherReviewAPI,
  checkStudentTicketAPI,
} from "@/services/apiTeacherReview";
import { toast } from "react-toastify";
import { getAsyncGradingState } from "@/lib/asyncGradingResult";
import { TEACHER_RUBRICS } from "@/lib/teacherGrading";
import {
  buildWritingReviewModel,
  buildSpeakingReviewModel,
  buildObjectiveReviewRows,
} from "@/lib/testResultReviewModel";

function HeroStat({ label, value }) {
  return (
    <div className="bg-white/15 backdrop-blur rounded-2xl px-4 py-2 text-center min-w-[82px]">
      <div className="text-lg font-black text-white leading-none">{value}</div>
      <div className="text-[10px] font-bold uppercase tracking-wide text-white/80 mt-1">
        {label}
      </div>
    </div>
  );
}

const fmt = (s) => `${Math.floor((s || 0) / 60)}:${String((s || 0) % 60).padStart(2, "0")}`;

function GradingInProgressView({
  skill,
  scoredCount,
  totalCount,
  isSpeaking,
  showSubmission,
  onToggleSubmission,
  submissionNode,
}) {
  const pct = totalCount > 0 ? Math.min(95, Math.max(15, Math.round((scoredCount / totalCount) * 100))) : 25;
  const steps = isSpeaking
    ? [
        { label: "Chuyển giọng nói thành văn bản (Whisper STT)", done: scoredCount > 0 },
        { label: "Phân tích phát âm & độ trôi chảy (Acoustic AI)", done: scoredCount > 0 },
        { label: "Chấm 4 tiêu chí IELTS & tổng hợp điểm Band", done: false },
      ]
    : [
        { label: "Tiếp nhận bài viết & kiểm tra cấu trúc", done: true },
        { label: "Chấm điểm 4 tiêu chí IELTS (TA, CC, LR, GRA)", done: scoredCount > 0 },
        { label: "Tổng hợp Band điểm & gợi ý sửa lỗi chi tiết", done: false },
      ];

  return (
    <div className="space-y-5">
      <Card className="p-6 sm:p-8 text-center">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-[#3730a3] to-[#4f46e5] text-white flex items-center justify-center shadow-[0_5px_0_#312e81] mb-4 animate-pulse">
          <Sparkles className="w-8 h-8" />
        </div>
        <h2
          className="text-xl sm:text-2xl font-black text-[#1e1b4b] mb-1.5"
          style={{ fontFamily: "Nunito, sans-serif" }}
        >
          Hệ thống đang chấm bài {skill} của bạn...
        </h2>
        <p className="text-sm text-[#64748b] max-w-md mx-auto mb-5">
          Hệ thống sẽ hiển thị trọn bộ điểm Band, phân tích 4 tiêu chí và góp ý chi tiết ngay khi hoàn tất tất cả các phần (thường mất 15–30 giây).
        </p>

        {/* Progress bar */}
        <div className="max-w-md mx-auto mb-5">
          <div className="flex items-center justify-between text-xs font-extrabold text-[#4338ca] mb-1.5">
            <span>Tiến độ chấm bài</span>
            <span>
              {scoredCount}/{totalCount || 1} phần đã hoàn tất
            </span>
          </div>
          <div className="h-3 rounded-full bg-indigo-100/90 ring-1 ring-inset ring-indigo-200 overflow-hidden p-[2px]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#4f46e5] to-[#0284c7] transition-all duration-700"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Pipeline step checklist */}
        <div className="max-w-md mx-auto text-left space-y-2 mb-6">
          {steps.map((st, idx) => (
            <div
              key={idx}
              className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl border-2 text-xs font-bold ${
                st.done
                  ? "bg-[#f0fdf4] border-[#bbf7d0] text-[#047857]"
                  : "bg-[#fafafc] border-[#e6e6ed] text-[#475569]"
              }`}
            >
              {st.done ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Clock className="w-3.5 h-3.5 shrink-0" />}
              <span>{st.label}</span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleSubmission}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#eef2ff] text-[#4338ca] font-extrabold text-xs uppercase tracking-wide hover:bg-[#e0e7ff] transition"
        >
          <FileText className="w-3.5 h-3.5" />
          {showSubmission ? "Ẩn bài làm của bạn" : "Xem lại bài làm trong lúc chờ"}
        </button>
      </Card>

      {showSubmission && submissionNode}
    </div>
  );
}

export const IELTSTestResultReview = ({ testResultId, user, onBack, onRetake }) => {
  const [searchParams] = useSearchParams();
  const focusTeacher = searchParams.get("view") === "teacher";
  const teacherSectionRef = useRef(null);
  const [review, setReview] = useState("none");
  const [reviewTicket, setReviewTicket] = useState(null);
  const [activeTab, setActiveTab] = useState("overall");
  const [expandedSpeakingPart, setExpandedSpeakingPart] = useState(0);
  const [peekSubmissionWhileGrading, setPeekSubmissionWhileGrading] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  const [pollTimedOut, setPollTimedOut] = useState(false);

  useEffect(() => {
    if (focusTeacher && review === "completed" && teacherSectionRef.current) {
      const t = setTimeout(() => {
        teacherSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 250);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [focusTeacher, review, loading]);

  React.useEffect(() => {
    if (!testResultId) return undefined;
    const controller = new AbortController();
    let nextPoll;
    setData(null);
    setLoading(true);
    setPollTimedOut(false);
    setActiveTab("overall");

    const deadline = setTimeout(() => {
      controller.abort();
      clearTimeout(nextPoll);
      setLoading(false);
      setPollTimedOut(true);
    }, 90_000);

    const fetchResult = async (retry = false) => {
      let shouldPoll = retry;
      try {
        const response = await getTestResultAndAnswersAPI(testResultId, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        const payload = response?.data || response;
        setData(payload);
        shouldPoll = getAsyncGradingState(payload) === "pending";
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("load result failed", error);
      }

      setLoading(false);
      if (shouldPoll) {
        nextPoll = setTimeout(() => void fetchResult(true), 3000);
      } else {
        clearTimeout(deadline);
      }
    };

    void fetchResult();
    return () => {
      controller.abort();
      clearTimeout(nextPoll);
      clearTimeout(deadline);
    };
  }, [testResultId, refresh]);

  React.useEffect(() => {
    if (!testResultId) return undefined;
    let mounted = true;
    checkStudentTicketAPI(testResultId)
      .then((res) => {
        if (!mounted) return;
        const ticket = res?.data || res;
        if (ticket && ticket.idTicket) {
          setReviewTicket(ticket);
          const status = (ticket.status || "").toUpperCase();
          if (status === "PENDING") setReview("pending");
          else if (status === "CLAIMED" || status === "IN_PROGRESS") setReview("claimed");
          else if (status === "COMPLETED") setReview("completed");
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [testResultId]);

  const handleRequestReview = async () => {
    if (!user?.idUser) {
      toast.error("Vui lòng đăng nhập để yêu cầu chấm.");
      return;
    }
    try {
      const res = await requestTeacherReviewAPI(testResultId, user.idUser);
      const ticket = res?.data || res;
      setReviewTicket(ticket);
      setReview("pending");
      toast.success(res?.message || "Đã gửi yêu cầu chấm tới giáo viên.");
    } catch (e) {
      const msg = e?.response?.data?.message || "Không thể gửi yêu cầu. Vui lòng thử lại.";
      toast.error(msg);
    }
  };

  const writingSubmissions = useMemo(() => {
    const raw = data?.writingSubmissions || data?.writingSubmission || [];
    return Object.values(
      raw.reduce((acc, s) => {
        const key = s.idWritingTask;
        const prev = acc[key];
        if (!prev || new Date(s.submittedAt || 0) > new Date(prev.submittedAt || 0)) {
          acc[key] = s;
        }
        return acc;
      }, {}),
    ).sort((a, b) => {
      const order = { TASK1: 1, TASK2: 2 };
      const at = order[(data?.test?.writingTasks || []).find((w) => w.idWritingTask === a.idWritingTask)?.taskType] || 9;
      const bt = order[(data?.test?.writingTasks || []).find((w) => w.idWritingTask === b.idWritingTask)?.taskType] || 9;
      return at - bt;
    });
  }, [data]);

  const speakingSubmissions = useMemo(() => {
    const raw = data?.speakingSubmissions || data?.speakingSubmission || [];
    return Object.values(
      raw.reduce((acc, s) => {
        const key = s.idSpeakingTask;
        const prev = acc[key];
        if (!prev || new Date(s.submittedAt || 0) > new Date(prev.submittedAt || 0)) {
          acc[key] = s;
        }
        return acc;
      }, {}),
    ).sort((a, b) => {
      const order = { PART1: 1, PART2: 2, PART3: 3 };
      const at = order[(data?.test?.speakingTasks || []).find((t) => t.idSpeakingTask === a.idSpeakingTask)?.part] || 9;
      const bt = order[(data?.test?.speakingTasks || []).find((t) => t.idSpeakingTask === b.idSpeakingTask)?.part] || 9;
      return at - bt;
    });
  }, [data]);

  const writingModel = useMemo(
    () => buildWritingReviewModel(data, writingSubmissions),
    [data, writingSubmissions],
  );
  const speakingModel = useMemo(
    () => buildSpeakingReviewModel(data, speakingSubmissions),
    [data, speakingSubmissions],
  );
  const objectiveRows = useMemo(() => buildObjectiveReviewRows(data), [data]);

  const rawSkillForRubric = (
    data?.result?.skill ||
    data?.result?.testType ||
    data?.test?.testType ||
    ""
  ).toUpperCase();
  const isSpeakingForRubric = rawSkillForRubric === "SPEAKING";

  const teacherRubricEntries = useMemo(() => {
    if (review !== "completed" || !reviewTicket?.teacherFeedback) return [];
    const fb = reviewTicket.teacherFeedback;
    if (typeof fb === "string") {
      return fb.trim() ? [{ key: "generalFeedback", label: "Nhận xét tổng quát", text: fb.trim() }] : [];
    }
    if (typeof fb !== "object") return [];
    const rubricType =
      (reviewTicket.type || (isSpeakingForRubric ? "SPEAKING" : "WRITING")).toUpperCase();
    const known = TEACHER_RUBRICS[rubricType] || TEACHER_RUBRICS.WRITING;
    const labelMap = {
      taskResponse: "🎯 Task Response / Achievement",
      coherenceAndCohesion: "🔗 Coherence & Cohesion",
      fluencyAndCoherence: "🗣️ Fluency & Coherence",
      lexicalResource: "📚 Lexical Resource",
      grammaticalRangeAndAccuracy: "✍️ Grammatical Range & Accuracy",
      pronunciation: "🎤 Pronunciation",
      generalFeedback: "💬 Nhận xét tổng quát của Giáo viên",
    };
    const entries = [];
    const seen = new Set();
    for (const [key, fallbackLabel] of known) {
      const val = fb[key];
      if (typeof val === "string" && val.trim()) {
        entries.push({ key, label: labelMap[key] || fallbackLabel, text: val.trim() });
        seen.add(key);
      }
    }
    for (const [key, val] of Object.entries(fb)) {
      if (!seen.has(key) && typeof val === "string" && val.trim()) {
        entries.push({ key, label: labelMap[key] || key, text: val.trim() });
      }
    }
    return entries;
  }, [review, reviewTicket, isSpeakingForRubric]);

  if (loading) {
    return (
      <div className="min-h-screen w-full bg-gradient-to-br from-[#eef2ff] via-[#f1f1f6] to-[#eff6ff] py-10 px-4">
        <div className="mx-auto max-w-4xl space-y-5">
          <div className="h-44 rounded-3xl bg-gradient-to-r from-[#6366f1]/40 to-[#a855f7]/40 animate-pulse" />
          <div className="h-32 rounded-3xl bg-white border-2 border-[#e6e6ed] animate-pulse" />
          <div className="h-56 rounded-3xl bg-white border-2 border-[#e6e6ed] animate-pulse" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-[#64748b] p-6">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center">
          <AlertCircle className="w-7 h-7" />
        </div>
        <div className="font-bold text-[#1e1b4b]">Không tải được kết quả bài thi.</div>
        <PillButton onClick={() => setRefresh((count) => count + 1)}>Tải lại</PillButton>
      </div>
    );
  }

  const result = data.result || data;
  const band = Number(result.band_score ?? result.bandScore ?? 0);
  const skill = result.skill || result.testType || data?.test?.testType || "IELTS";
  const testTitle = result.testTitle || result.title || data?.test?.title || "IELTS Test";
  const duration = result.duration || 0;
  const isWriting =
    (skill || "").toUpperCase() === "WRITING" ||
    (data?.test?.testType || "").toUpperCase() === "WRITING";
  const isSpeaking =
    (skill || "").toUpperCase() === "SPEAKING" ||
    (data?.test?.testType || "").toUpperCase() === "SPEAKING";

  const correctCount =
    result.total_correct ??
    result.totalCorrect ??
    objectiveRows.filter((r) => r.isCorrect).length;
  const totalQ =
    result.total_questions ?? result.totalQuestions ?? objectiveRows.length;

  const activeSubs = isSpeaking ? speakingSubmissions : writingSubmissions;
  const scoredSubsCount = activeSubs.filter((s) => typeof s.aiOverallScore === "number").length;
  const gradingState = getAsyncGradingState(data);
  const isGradingPending = (isWriting || isSpeaking) && gradingState === "pending" && !pollTimedOut;
  const isGradingFailed = (isWriting || isSpeaking) && gradingState === "failed";

  const teacherReviewCard = (isWriting || isSpeaking) && (
    <div ref={teacherSectionRef} id="teacher-review-section">
      {review === "completed" && reviewTicket ? (
        <Card className="!p-0 overflow-hidden border-[#a7f3d0]">
          <div className="bg-gradient-to-r from-[#059669] via-[#10b981] to-[#14b8a6] px-5 py-4 text-white flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center shrink-0">
                <GraduationCap className="w-6 h-6 text-white" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-white/85">
                  Kết quả chấm điểm bởi Giáo viên
                </div>
                <h3
                  className="text-lg font-black leading-snug truncate"
                  style={{ fontFamily: "Nunito, sans-serif" }}
                >
                  {reviewTicket.teacher?.nameUser?.trim() ||
                    reviewTicket.teacher?.email?.trim() ||
                    "Giáo viên IELTS"}
                </h3>
                {(reviewTicket.submittedAt || reviewTicket.updatedAt) && (
                  <p className="text-[11px] text-white/85">
                    Chấm lúc{" "}
                    {new Date(reviewTicket.submittedAt || reviewTicket.updatedAt).toLocaleString("vi-VN", {
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="bg-white/15 backdrop-blur rounded-2xl px-3.5 py-2 text-center">
                <div className="text-[10px] font-bold uppercase text-white/80">Band AI</div>
                <div className="text-lg font-black leading-none mt-0.5">
                  {band > 0 ? band.toFixed(1) : "—"}
                </div>
              </div>
              <div className="bg-white text-[#047857] rounded-2xl px-4 py-2 text-center shadow-[0_3px_0_rgba(0,0,0,0.18)]">
                <div className="text-[10px] font-extrabold uppercase text-[#059669]">Band Giáo viên</div>
                <div className="text-2xl font-black leading-none mt-0.5">
                  {typeof reviewTicket.teacherBandScore === "number"
                    ? reviewTicket.teacherBandScore.toFixed(1)
                    : "—"}
                </div>
              </div>
            </div>
          </div>

          <div className="p-5 bg-[#f0fdf4]/40 space-y-3">
            {teacherRubricEntries.length > 0 ? (
              <div className="grid sm:grid-cols-2 gap-3">
                {teacherRubricEntries.map((entry) => (
                  <div
                    key={entry.key}
                    className={`rounded-2xl border-2 border-[#bbf7d0] bg-white p-4 ${
                      entry.key === "generalFeedback" ? "sm:col-span-2 bg-[#f0fdf4]/70" : ""
                    }`}
                  >
                    <div className="text-xs font-black text-[#047857] mb-1.5">
                      {entry.label}
                    </div>
                    <p className="text-sm text-[#334155] leading-relaxed whitespace-pre-wrap">
                      {entry.text}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[#475569]">
                Giáo viên đã chấm hoàn tất bài làm của bạn với điểm Band{" "}
                <strong>{reviewTicket.teacherBandScore?.toFixed?.(1) ?? "—"}</strong>.
              </p>
            )}
          </div>
        </Card>
      ) : (
        <Card className="p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#f3e8ff] flex items-center justify-center text-2xl shrink-0">
                👨‍🏫
              </div>
              <div>
                <h3 className="font-extrabold text-[#1e1b4b]">Chấm điểm bởi giáo viên</h3>
                <p className="text-sm text-[#64748b] font-medium">
                  Nhận đánh giá chuyên sâu từ giáo viên thật để cải thiện nhanh hơn.
                </p>
              </div>
            </div>
            {review === "none" && (
              <PillButton variant="purple" onClick={handleRequestReview}>
                Yêu cầu chấm
              </PillButton>
            )}
            {review === "pending" && (
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#fef3c7] text-[#b45309] font-bold text-sm whitespace-nowrap">
                ⏳ Đang chờ giáo viên nhận bài
              </span>
            )}
            {review === "claimed" && (
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#cffafe] text-[#0e7490] font-bold text-sm whitespace-nowrap">
                ✅{" "}
                {reviewTicket?.teacher?.nameUser?.trim() ||
                  reviewTicket?.teacher?.email?.trim() ||
                  "Giáo viên"}{" "}
                đang chấm
              </span>
            )}
          </div>
        </Card>
      )}
    </div>
  );

  const rawSubmissionPreview = (
    <Card className="p-5 space-y-3">
      <h3 className="font-extrabold text-[#1e1b4b] flex items-center gap-2">
        📄 Bài làm đã nộp
      </h3>
      {isWriting &&
        writingModel.tasks.map((t) => (
          <div key={t.id} className="rounded-2xl border-2 border-[#e0e7ff] bg-[#eef2ff]/60 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="px-2.5 py-0.5 rounded-lg bg-white border border-[#a5b4fc] text-xs font-black text-[#4338ca]">
                {t.label}
              </span>
              <span className="text-xs font-bold text-[#64748b]">{t.wordCount} từ</span>
            </div>
            <div className="text-sm text-[#334155] whitespace-pre-wrap leading-relaxed">
              {t.submissionText || "(Bỏ trống)"}
            </div>
          </div>
        ))}
      {isSpeaking &&
        speakingModel.parts.map((p) => (
          <div key={p.id} className="rounded-2xl border-2 border-[#fbcfe8] bg-[#fdf2f8]/60 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-lg bg-white border border-[#f9a8d4] text-xs font-black text-[#be185d]">
                {p.label}
              </span>
              {p.audioUrl && (
                <audio controls preload="none" src={p.audioUrl} className="h-8 max-w-[240px]" />
              )}
            </div>
            {p.transcript && (
              <p className="text-sm text-[#334155] italic">"{p.transcript}"</p>
            )}
          </div>
        ))}
    </Card>
  );

  const selectedWritingTask =
    isWriting && activeTab !== "overall"
      ? writingModel.tasks.find((t) => t.key === activeTab) || writingModel.tasks[0]
      : null;

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#eef2ff] via-[#f1f1f6] to-[#eff6ff] py-6 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-4xl space-y-5">
        {/* HERO SUMMARY CARD */}
        <Card className="!p-0 overflow-hidden">
          <div className="bg-gradient-to-br from-[#1e1b4b] via-[#3730a3] to-[#4f46e5] p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              {isGradingFailed ? (
                <div className="bg-rose-500/25 backdrop-blur rounded-3xl p-5 text-white text-center w-[150px] h-[150px] flex flex-col items-center justify-center border border-white/25">
                  <div className="text-3xl">⚠️</div>
                  <div className="text-xs font-extrabold uppercase mt-2">AI chấm lỗi</div>
                  <div className="text-[11px] mt-1 opacity-85">Vui lòng thử lại</div>
                </div>
              ) : pollTimedOut && gradingState === "pending" ? (
                <button
                  type="button"
                  className="rounded-3xl bg-white/15 border border-white/30 p-5 text-white font-bold text-sm hover:bg-white/25 transition w-[150px] h-[150px]"
                  onClick={() => setRefresh((count) => count + 1)}
                >
                  ⏳ Chưa có điểm tổng. Bấm để tải lại
                </button>
              ) : (
                <ScoreRing value={band} loading={isGradingPending} />
              )}

              <div className="flex-1 text-center sm:text-left text-white min-w-0">
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/20 text-xs font-extrabold uppercase tracking-wide mb-2">
                  {isGradingPending ? "⏳ Đang chấm AI" : "✓ Hoàn thành"}
                </span>
                <h1
                  className="text-2xl font-black leading-snug"
                  style={{ fontFamily: "Nunito, sans-serif" }}
                >
                  IELTS {skill} — {testTitle}
                </h1>
                <p className="text-white/85 font-semibold text-sm mt-1">
                  {isGradingPending
                    ? `AI đang chấm bài (${scoredSubsCount}/${activeSubs.length || 1} phần)...`
                    : isWriting
                      ? `Đã chấm AI hoàn tất (${writingModel.tasks.length} phần)`
                      : isSpeaking
                        ? `Đã chấm AI hoàn tất (${speakingModel.parts.length} phần)`
                        : `Đúng ${correctCount}/${totalQ} câu`}
                </p>

                {!isGradingPending && isSpeaking && speakingModel.hasTranscriptEstimate && (
                  <p className="mt-1 text-xs text-white/85">
                    * Một số phần ước lượng từ bản chép lời do dịch vụ phân tích phát âm không khả dụng lúc chấm.
                  </p>
                )}

                {!isGradingPending && (
                  <div className="flex flex-wrap justify-center sm:justify-start gap-3 mt-4">
                    <HeroStat label="Kỹ năng" value={skill} />
                    <HeroStat label="Thời gian" value={fmt(duration)} />
                    {isWriting ? (
                      writingModel.tasks.map((t) => (
                        <HeroStat
                          key={t.id}
                          label={t.label}
                          value={t.band != null ? t.band.toFixed(1) : "—"}
                        />
                      ))
                    ) : isSpeaking ? (
                      speakingModel.parts.map((p) => (
                        <HeroStat
                          key={p.id}
                          label={p.label}
                          value={p.band != null ? p.band.toFixed(1) : "—"}
                        />
                      ))
                    ) : (
                      <HeroStat label="Câu đúng" value={`${correctCount}/${totalQ}`} />
                    )}
                    {review === "completed" && typeof reviewTicket?.teacherBandScore === "number" && (
                      <HeroStat label="GV chấm" value={reviewTicket.teacherBandScore.toFixed(1)} />
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* UNIFIED LOADING SCREEN WHILE AI GRADES WRITING/SPEAKING */}
        {isGradingPending ? (
          <GradingInProgressView
            skill={skill}
            scoredCount={scoredSubsCount}
            totalCount={activeSubs.length}
            isSpeaking={isSpeaking}
            showSubmission={peekSubmissionWhileGrading}
            onToggleSubmission={() => setPeekSubmissionWhileGrading((v) => !v)}
            submissionNode={rawSubmissionPreview}
          />
        ) : isWriting ? (
          /* ===================== WRITING: OVERALL + TASK 1 + TASK 2 TABS ===================== */
          <div className="space-y-5">
            {teacherReviewCard}

            {/* 3-Tab Switcher */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("overall")}
                className={`px-4 py-2.5 rounded-2xl text-sm font-extrabold transition-all ${
                  activeTab === "overall"
                    ? "bg-[#6366f1] text-white shadow-[0_3px_0_#4338ca]"
                    : "bg-white text-[#64748b] border-2 border-[#e6e6ed] hover:border-[#6366f1]"
                }`}
              >
                🏆 Tổng quan (Overall)
              </button>
              {writingModel.tasks.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key)}
                  className={`px-4 py-2.5 rounded-2xl text-sm font-extrabold transition-all flex items-center gap-2 ${
                    activeTab === t.key
                      ? "bg-[#6366f1] text-white shadow-[0_3px_0_#4338ca]"
                      : "bg-white text-[#64748b] border-2 border-[#e6e6ed] hover:border-[#6366f1]"
                  }`}
                >
                  <span>{t.taskType === "TASK1" ? "📊" : "✍️"} {t.label}</span>
                  {t.band != null && (
                    <span
                      className={`px-2 py-0.5 rounded-lg text-xs font-black ${
                        activeTab === t.key ? "bg-white/20 text-white" : "bg-[#eef2ff] text-[#4338ca]"
                      }`}
                    >
                      {t.band.toFixed(1)}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {activeTab === "overall" ? (
              <div className="space-y-5">
                {/* Task 1 vs Task 2 clean summary cards */}
                {writingModel.tasks.length > 0 && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {writingModel.tasks.map((t) => {
                      const tone = bandTone(t.band ?? 0);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setActiveTab(t.key)}
                          className="text-left bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] hover:border-[#6366f1] p-5 transition-all group"
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="px-2.5 py-1 rounded-xl bg-[#eef2ff] text-[#4338ca] text-xs font-black">
                              {t.label}
                            </span>
                            <span className={`px-3 py-1 rounded-xl text-base font-black ${tone.bg} ${tone.text}`}>
                              Band {t.band != null ? t.band.toFixed(1) : "—"}
                            </span>
                          </div>
                          <div className="font-extrabold text-sm text-[#1e1b4b] line-clamp-2 mb-2">
                            {t.title}
                          </div>
                          <div className="flex items-center justify-between text-xs text-[#64748b] font-bold">
                            <span>{t.wordCount} từ đã viết</span>
                            <span className="text-[#6366f1] group-hover:translate-x-0.5 transition">
                              Xem chi tiết →
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <CriteriaOverviewGrid
                  criteria={writingModel.averageCriteria}
                  title="📊 Điểm trung bình 4 tiêu chí Writing"
                />

                <Card className="p-5">
                  <h3 className="font-black text-[#1d4ed8] flex items-center gap-2 mb-2 text-base">
                    🏆 Nhận xét tổng quát
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-line">
                    {result.overallFeedback ||
                      result.feedback ||
                      writingModel.overallFeedback ||
                      `Bạn đạt Band ${band.toFixed(1)}. Chọn từng tab Task 1 / Task 2 để xem chi tiết nhận xét và sửa lỗi.`}
                  </p>
                </Card>
              </div>
            ) : selectedWritingTask ? (
              <div className="space-y-5">
                {/* Task prompt + student essay */}
                <Card className="p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="px-2.5 py-0.5 rounded-lg bg-[#eef2ff] text-[#4338ca] text-xs font-black uppercase">
                        {selectedWritingTask.label}
                      </span>
                      <h3 className="text-base font-black text-[#1e1b4b] mt-1">
                        {selectedWritingTask.title}
                      </h3>
                    </div>
                    {selectedWritingTask.band != null && (
                      <div className="px-4 py-2 rounded-2xl bg-[#eef2ff] border-2 border-[#c7d2fe] text-center">
                        <div className="text-[10px] font-extrabold uppercase text-[#6366f1]">
                          Điểm {selectedWritingTask.label}
                        </div>
                        <div className="text-2xl font-black text-[#4338ca] leading-none mt-0.5">
                          {selectedWritingTask.band.toFixed(1)}
                        </div>
                      </div>
                    )}
                  </div>

                  {selectedWritingTask.instructions && (
                    <div className="rounded-2xl bg-[#f8fafc] border border-[#e6e6ed] p-3.5 text-xs text-[#475569] leading-relaxed whitespace-pre-line">
                      <div className="font-extrabold text-[#1e1b4b] mb-1">Đề bài:</div>
                      {selectedWritingTask.instructions}
                    </div>
                  )}

                  {selectedWritingTask.image && (
                    <img
                      src={selectedWritingTask.image}
                      alt={selectedWritingTask.title}
                      className="max-h-72 rounded-2xl border-2 border-[#e6e6ed] mx-auto object-contain bg-white"
                    />
                  )}

                  <div className="rounded-2xl border-2 border-[#e0e7ff] bg-[#eef2ff]/40 p-4">
                    <div className="flex items-center justify-between text-xs font-extrabold text-[#4338ca] mb-2">
                      <span>📄 Bài viết của bạn</span>
                      <span>{selectedWritingTask.wordCount} từ</span>
                    </div>
                    <div className="text-sm text-[#334155] whitespace-pre-wrap leading-relaxed">
                      {selectedWritingTask.submissionText || "(Chưa nộp bài viết cho phần này)"}
                    </div>
                  </div>
                </Card>

                {selectedWritingTask.feedback && (
                  <Card className="p-5">
                    <h3 className="font-black text-[#1d4ed8] mb-2 text-base">
                      💬 Nhận xét {selectedWritingTask.label}
                    </h3>
                    <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-line">
                      {selectedWritingTask.feedback}
                    </p>
                  </Card>
                )}

                <CriteriaList
                  criteria={selectedWritingTask.criteria}
                  title={`📊 4 tiêu chí chấm điểm · ${selectedWritingTask.label}`}
                />
                <Corrections
                  corrections={selectedWritingTask.corrections}
                  title={`⚡ Sửa lỗi & gợi ý cải thiện · ${selectedWritingTask.label}`}
                />
              </div>
            ) : null}
          </div>
        ) : isSpeaking ? (
          /* ===================== SPEAKING: OVERALL DEFAULT + PART 1/2/3 ACCORDIONS ===================== */
          <div className="space-y-5">
            {teacherReviewCard}

            <CriteriaOverviewGrid
              criteria={speakingModel.averageCriteria}
              title="🎤 Điểm trung bình 4 tiêu chí Speaking"
            />

            <Card className="p-5">
              <h3 className="font-black text-[#1d4ed8] flex items-center gap-2 mb-2 text-base">
                🏆 Nhận xét tổng quát
              </h3>
              <p className="text-sm text-[#475569] leading-relaxed whitespace-pre-line">
                {result.overallFeedback ||
                  result.feedback ||
                  speakingModel.overallFeedback ||
                  `Bạn đạt Band ${band.toFixed(1)}. Mở từng Part bên dưới để nghe lại bản ghi âm, xem transcript và góp ý chi tiết.`}
              </p>
            </Card>

            {/* Per-Part Accordions (Audio + Transcript + Criteria + Corrections) */}
            {speakingModel.parts.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-base font-black text-[#1e1b4b] px-1">
                  🎧 Chi tiết từng phần nói (Part 1 · Part 2 · Part 3)
                </h2>
                {speakingModel.parts.map((part, idx) => {
                  const isOpen = expandedSpeakingPart === idx;
                  const tone = bandTone(part.band ?? 0);
                  return (
                    <Card key={part.id} className="!p-0 overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setExpandedSpeakingPart(isOpen ? -1 : idx)}
                        className="w-full px-5 py-4 flex items-center justify-between gap-3 hover:bg-[#fafafc] transition text-left"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="px-3 py-1 rounded-xl bg-[#fdf2f8] border border-[#fbcfe8] text-[#be185d] text-xs font-black shrink-0">
                            {part.label}
                          </span>
                          <span className="font-extrabold text-sm text-[#1e1b4b] truncate">
                            {part.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          {part.band != null && (
                            <span className={`px-2.5 py-1 rounded-xl text-xs font-black ${tone.bg} ${tone.text}`}>
                              Band {part.band.toFixed(1)}
                            </span>
                          )}
                          <span className={`text-[#94a3b8] transition-transform ${isOpen ? "rotate-180" : ""}`}>
                            ▾
                          </span>
                        </div>
                      </button>

                      {isOpen && (
                        <div className="px-5 pb-5 pt-2 border-t-2 border-[#f1f5f9] space-y-4">
                          {part.audioUrl && (
                            <div className="rounded-2xl bg-[#fdf2f8]/70 border border-[#fbcfe8] p-3.5 flex flex-wrap items-center justify-between gap-3">
                              <span className="text-xs font-extrabold text-[#be185d]">
                                🔊 Nghe lại bản ghi âm {part.label}
                              </span>
                              <audio controls preload="none" src={part.audioUrl} className="h-9 max-w-full" />
                            </div>
                          )}

                          {part.transcript && (
                            <div className="rounded-2xl bg-[#f8fafc] border border-[#e6e6ed] p-3.5">
                              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748b] mb-1">
                                📝 Bản chép lời (Transcript)
                              </div>
                              <p className="text-sm text-[#334155] leading-relaxed italic whitespace-pre-wrap">
                                "{part.transcript}"
                              </p>
                            </div>
                          )}

                          {part.feedback && (
                            <div className="text-sm text-[#475569] leading-relaxed whitespace-pre-line">
                              <strong className="text-[#1e1b4b]">Nhận xét {part.label}: </strong>
                              {part.feedback}
                            </div>
                          )}

                          {part.criteria.length > 0 && (
                            <CriteriaList
                              criteria={part.criteria}
                              title={`📊 Tiêu chí chấm điểm · ${part.label}`}
                            />
                          )}

                          {part.corrections.length > 0 && (
                            <Corrections
                              corrections={part.corrections}
                              title={`⚡ Sửa lỗi & gợi ý diễn đạt · ${part.label}`}
                            />
                          )}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ===================== READING & LISTENING: FULL Q&A + BREAKDOWN ===================== */
          <div className="space-y-5">
            {testResultId && <BreakdownCard idTestResult={testResultId} enabled />}
            <ObjectiveAnswerList rows={objectiveRows} />
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <PillButton variant="ghost" onClick={onBack}>
            ← Về trang đề thi
          </PillButton>
          <PillButton variant="primary" onClick={onRetake}>
            Làm lại đề này
          </PillButton>
        </div>
      </div>
    </div>
  );
};

export default IELTSTestResultReview;
