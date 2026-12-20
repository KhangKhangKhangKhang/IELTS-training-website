// src/Pages/client/grammar/[idGrammar].jsx
import React, { useState, useEffect, useCallback, useRef } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  getGrammarPracticeByTopicAPI,
  submitGrammarAnswerAPI,
  getGrammarDueReviewsAPI,
} from "@/services/apiGrammar";
import { loadPracticeQueue } from "@/lib/grammarLesson";
import { useAuth } from "@/context/authContext";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle,
  Copy,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";

const EXERCISE_TYPE_META = {
  multiple_choice: {
    label: "Trắc nghiệm",
    tone: "bg-[#eef2ff] text-[#4338ca] border-[#c7d2fe]",
    guide: "Chọn một đáp án đúng ngữ pháp nhất.",
  },
  cloze: {
    label: "Điền chỗ trống",
    tone: "bg-[#ecfeff] text-[#0e7490] border-[#a5f3fc]",
    guide: "Điền đúng từ hoặc cụm từ còn thiếu vào chỗ trống (chú ý gợi ý trong ngoặc nếu có).",
  },
  error_correction: {
    label: "Tìm & Sửa lỗi sai",
    tone: "bg-[#fff1f2] text-[#be123c] border-[#fecdd3]",
    guide: "Câu dưới đây có 1 lỗi ngữ pháp — hãy viết lại TOÀN BỘ câu đã sửa đúng (có thể bấm chép câu gốc để sửa nhanh).",
  },
  transformation: {
    label: "Viết lại câu",
    tone: "bg-[#fffbeb] text-[#b45309] border-[#fde68a]",
    guide: "Viết lại câu hoàn chỉnh giữ nguyên nghĩa theo đúng yêu cầu bên dưới.",
  },
};

const PROFICIENCY_VI = {
  MASTERED: "Đã thành thạo",
  STRONG: "Tốt",
  MEDIUM: "Đang tiến bộ",
  WEAK: "Cần ôn thêm",
  UNKNOWN: "Mới bắt đầu",
};

function ClozeSentenceDisplay({ sentence, filledValue }) {
  const parts = String(sentence || "").split("___");
  return (
    <p className="text-base sm:text-lg font-bold text-[#1e1b4b] leading-relaxed">
      {parts.map((part, idx) => (
        <React.Fragment key={idx}>
          <span>{part}</span>
          {idx < parts.length - 1 && (
            <span className="inline-flex items-center px-3 py-0.5 mx-1 rounded-xl border-2 border-dashed border-[#6366f1] bg-[#eef2ff] text-[#4338ca] font-extrabold text-sm align-baseline">
              {filledValue?.trim() ? filledValue.trim() : "______"}
            </span>
          )}
        </React.Fragment>
      ))}
    </p>
  );
}

const GrammarPractice = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { idGrammar } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const basePath = location.pathname.startsWith("/teacher")
    ? "/teacher/grammar"
    : "/grammar";
  const lessonPath = `${basePath}/${idGrammar}`;
  const startInDueMode = searchParams.get("mode") === "due";

  const [queue, setQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [exercise, setExercise] = useState(null);
  const [userAnswer, setUserAnswer] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [dueCount, setDueCount] = useState(0);
  const [dueMode, setDueMode] = useState(false);
  const requestSeqRef = useRef(0);

  const exerciseToView = (item, total) => ({
    idExercise: item.id,
    idGrammar: item.idGrammar,
    type: item.type,
    content: item.content || {},
    title: item.title || "Luyện tập Ngữ pháp",
    progress: { total },
  });

  const loadDueCount = useCallback(async () => {
    if (!user?.idUser) return;
    try {
      const res = await getGrammarDueReviewsAPI(user.idUser, idGrammar);
      const list = Array.isArray(res?.data) ? res.data : [];
      setDueCount(list.length);
    } catch (err) {
      console.error("Error loading due count:", err);
      setDueCount(0);
    }
  }, [user?.idUser, idGrammar]);

  const loadPracticeSet = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setResult(null);
    setUserAnswer("");
    setShowHint(false);
    setFinished(false);
    setCorrectCount(0);
    setWrongCount(0);
    setQueueIndex(0);
    try {
      const { queue: list } = await loadPracticeQueue({
        preferDue: false,
        userId: user?.idUser,
        fetchPractice: () => getGrammarPracticeByTopicAPI(idGrammar, 10),
      });
      if (seq !== requestSeqRef.current) return;
      setDueMode(false);
      setQueue(list);
      setExercise(list.length ? exerciseToView(list[0], list.length) : null);
    } catch (error) {
      console.error("Error:", error);
      if (seq !== requestSeqRef.current) return;
      setQueue([]);
      setExercise(null);
    } finally {
      if (seq === requestSeqRef.current) setLoading(false);
    }
  }, [idGrammar, user?.idUser]);

  const loadDueExercise = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setResult(null);
    setUserAnswer("");
    setShowHint(false);
    setFinished(false);
    setCorrectCount(0);
    setWrongCount(0);
    setQueueIndex(0);
    try {
      const outcome = await loadPracticeQueue({
        preferDue: true,
        userId: user?.idUser,
        fetchDue: () => getGrammarDueReviewsAPI(user.idUser, idGrammar),
        fetchPractice: () => getGrammarPracticeByTopicAPI(idGrammar, 10),
      });
      if (seq !== requestSeqRef.current) return;
      setDueMode(outcome.dueMode);
      setDueCount(outcome.dueCount);
      setQueue(outcome.queue);
      setExercise(
        outcome.queue.length
          ? exerciseToView(outcome.queue[0], outcome.queue.length)
          : null,
      );
    } catch (err) {
      console.error("Error loading due exercise:", err);
      if (seq !== requestSeqRef.current) return;
      setDueMode(false);
      setQueue([]);
      setExercise(null);
    } finally {
      if (seq === requestSeqRef.current) setLoading(false);
    }
  }, [user?.idUser, idGrammar]);

  useEffect(() => {
    if (startInDueMode && user?.idUser) {
      loadDueExercise();
    } else {
      loadPracticeSet();
      loadDueCount();
    }
  }, [startInDueMode, user?.idUser, loadPracticeSet, loadDueExercise, loadDueCount]);

  const handleSubmit = async () => {
    const trimmed = String(userAnswer ?? "").trim();
    if (!trimmed || !exercise || submitting || result) return;
    try {
      setSubmitting(true);
      const data = await submitGrammarAnswerAPI(
        exercise.idGrammar,
        exercise.idExercise,
        trimmed,
      );
      const payload = data?.data ?? data;
      setResult(payload);
      if (payload?.isCorrect) setCorrectCount((c) => c + 1);
      else setWrongCount((w) => w + 1);
    } catch (error) {
      console.error("Error:", error);
      setResult({
        isCorrect: false,
        correctAnswer: "",
        explanation: "Không thể chấm bài lúc này. Vui lòng thử lại.",
      });
      setWrongCount((w) => w + 1);
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = async () => {
    const nextIdx = queueIndex + 1;
    if (nextIdx < queue.length) {
      setQueueIndex(nextIdx);
      setResult(null);
      setUserAnswer("");
      setShowHint(false);
      setExercise(exerciseToView(queue[nextIdx], queue.length));
      if (dueMode) await loadDueCount();
      return;
    }

    if (dueMode) {
      setDueMode(false);
      await loadDueCount();
    }
    setFinished(true);
  };

  const handleRestart = async () => {
    await loadPracticeSet();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fafafc] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#6366f1] border-t-transparent" />
      </div>
    );
  }

  if (finished) {
    const total = correctCount + wrongCount;
    const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fafafc] text-[#1e1b4b] p-6">
        <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_6px_0_#e6e6ed] p-8 max-w-md w-full text-center">
          <div className="text-5xl mb-3">{accuracy >= 70 ? "🎉" : "💪"}</div>
          <h1
            className="text-2xl font-black text-[#1e1b4b] mb-1.5"
            style={{ fontFamily: "Nunito, sans-serif" }}
          >
            Hoàn thành {queue.length} câu luyện tập!
          </h1>
          <p className="text-sm text-[#64748b] font-semibold mb-5">
            Độ chính xác: <strong className="text-[#4338ca]">{accuracy}%</strong> ({total} câu đã trả lời)
          </p>
          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="rounded-2xl bg-[#ecfdf5] border-2 border-[#a7f3d0] p-3">
              <p className="text-3xl font-black text-[#047857]">{correctCount}</p>
              <p className="text-xs font-extrabold uppercase text-[#047857]">Đúng</p>
            </div>
            <div className="rounded-2xl bg-[#fff1f2] border-2 border-[#fecdd3] p-3">
              <p className="text-3xl font-black text-[#be123c]">{wrongCount}</p>
              <p className="text-xs font-extrabold uppercase text-[#be123c]">Cần ôn lại</p>
            </div>
          </div>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleRestart}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#6366f1] text-white py-3 px-4 rounded-2xl font-extrabold uppercase tracking-wide text-xs shadow-[0_4px_0_#4338ca] hover:brightness-110 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Luyện lại bộ câu hỏi
            </button>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => navigate(lessonPath)}
                className="bg-[#eef2ff] text-[#4338ca] py-2.5 px-3 rounded-2xl font-extrabold text-xs border-2 border-[#c7d2fe] hover:bg-[#e0e7ff] transition cursor-pointer"
              >
                Xem bài học
              </button>
              <button
                type="button"
                onClick={() => navigate(basePath)}
                className="bg-white text-[#475569] py-2.5 px-3 rounded-2xl font-extrabold text-xs border-2 border-[#e6e6ed] hover:border-[#cbd5e1] transition cursor-pointer"
              >
                Về danh sách
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!exercise) {
    return (
      <div className="min-h-screen bg-[#fafafc] text-[#1e1b4b] flex items-center justify-center p-6">
        <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_4px_0_#e6e6ed] p-8 max-w-md w-full text-center space-y-4">
          <div className="text-4xl">📘</div>
          <p className="text-base font-black text-[#1e1b4b]">Chủ điểm này chưa có bài tập</p>
          <p className="text-xs text-[#64748b]">
            Hãy xem lại phần lý thuyết & ví dụ minh họa hoặc chọn một chủ điểm khác.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(lessonPath)}
              className="bg-[#6366f1] text-white px-4 py-2.5 rounded-2xl font-extrabold text-xs shadow-[0_3px_0_#4338ca] cursor-pointer"
            >
              Xem lại bài học
            </button>
            <button
              type="button"
              onClick={() => navigate(basePath)}
              className="bg-white text-[#475569] border-2 border-[#e6e6ed] px-4 py-2.5 rounded-2xl font-extrabold text-xs cursor-pointer"
            >
              Về danh sách
            </button>
          </div>
        </div>
      </div>
    );
  }

  const progressPct = queue.length
    ? Math.round(((queueIndex + 1) / queue.length) * 100)
    : 0;
  const typeMeta =
    EXERCISE_TYPE_META[exercise.type] || EXERCISE_TYPE_META.multiple_choice;

  return (
    <div className="min-h-screen bg-[#fafafc] text-[#1e1b4b] py-6 px-4 sm:px-6 [color-scheme:light]">
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => navigate(lessonPath)}
            className="w-10 h-10 rounded-2xl bg-white border-2 border-[#e6e6ed] text-[#475569] hover:border-[#6366f1] hover:text-[#4338ca] flex items-center justify-center transition cursor-pointer"
            title="Quay lại bài học"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1 min-w-[160px]">
            <h1
              className="text-xl font-black text-[#1e1b4b]"
              style={{ fontFamily: "Nunito, sans-serif" }}
            >
              {exercise.title}
            </h1>
            <p className="text-xs font-bold text-[#64748b]">
              Câu {queueIndex + 1} / {queue.length} · Đúng {correctCount} · Sai {wrongCount}
            </p>
          </div>
          {dueCount > 0 && !dueMode && (
            <button
              type="button"
              onClick={() => {
                setDueMode(true);
                loadDueExercise();
              }}
              className="text-xs bg-[#fff7ed] text-[#c2410c] px-3 py-1.5 rounded-xl border-2 border-[#fdba74] hover:bg-[#ffedd5] font-extrabold whitespace-nowrap cursor-pointer"
            >
              🔔 Ôn {dueCount} câu đến hạn
            </button>
          )}
          {dueMode && (
            <span className="text-xs bg-[#f3e8ff] text-[#6b21a8] px-3 py-1.5 rounded-xl border-2 border-[#d8b4fe] font-extrabold whitespace-nowrap">
              📚 Chế độ ôn SM-2
            </span>
          )}
          <button
            type="button"
            onClick={() => navigate(lessonPath)}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold bg-[#eef2ff] text-[#4338ca] px-3.5 py-2 rounded-xl border-2 border-[#c7d2fe] hover:bg-[#e0e7ff] whitespace-nowrap cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Xem lại lý thuyết
          </button>
        </div>

        {/* Progress Bar */}
        <div className="bg-white rounded-2xl border-2 border-[#e6e6ed] p-3.5">
          <div className="flex justify-between text-xs font-extrabold text-[#64748b] mb-1.5">
            <span>Tiến độ phiên luyện</span>
            <span className="text-[#4338ca]">{progressPct}%</span>
          </div>
          <div className="w-full bg-[#f1f1f6] rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-gradient-to-r from-[#6366f1] to-[#a855f7] h-full rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Exercise Card */}
        <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_4px_0_#e6e6ed] p-6 space-y-5">
          <div className="space-y-1.5">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-xl border ${typeMeta.tone}`}
            >
              {typeMeta.label}
            </span>
            <p className="text-xs font-semibold text-[#64748b]">{typeMeta.guide}</p>
          </div>

          {/* 1. Error Correction */}
          {exercise.type === "error_correction" && (
            <div className="space-y-3">
              <div className="rounded-2xl border-2 border-[#fecdd3] bg-[#fff1f2]/60 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#be123c]">
                    ❌ Câu cần sửa
                  </span>
                  {!result && (
                    <button
                      type="button"
                      onClick={() => setUserAnswer(exercise.content.wrong || "")}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#fecdd3] text-[11px] font-extrabold text-[#be123c] hover:bg-[#ffe4e6] transition cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      Chép câu gốc để sửa nhanh
                    </button>
                  )}
                </div>
                <p className="text-base font-bold text-[#1e1b4b] leading-relaxed">
                  {exercise.content.wrong}
                </p>
              </div>

              {exercise.content.hint && (
                <div>
                  {!showHint ? (
                    <button
                      type="button"
                      onClick={() => setShowHint(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#4338ca] hover:underline cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      Hiện gợi ý lỗi sai
                    </button>
                  ) : (
                    <div className="rounded-xl bg-[#fffbeb] border border-[#fde68a] px-3.5 py-2 text-xs font-semibold text-[#92400e]">
                      💡 Gợi ý: {exercise.content.hint}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-extrabold text-[#475569] mb-1.5">
                  Viết lại toàn bộ câu đã sửa đúng:
                </label>
                <textarea
                  rows={2}
                  disabled={Boolean(result)}
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder="Nhập lại toàn bộ câu hoàn chỉnh sau khi sửa lỗi..."
                  className="w-full bg-white text-[#1e1b4b] placeholder:text-[#94a3b8] border-2 border-[#e6e6ed] rounded-2xl px-4 py-3 text-sm font-semibold outline-none focus:border-[#6366f1] disabled:bg-[#f8fafc]"
                />
              </div>
            </div>
          )}

          {/* 2. Cloze */}
          {exercise.type === "cloze" && (
            <div className="space-y-4">
              <div className="rounded-2xl border-2 border-[#e0e7ff] bg-[#f8fafc] p-4">
                <ClozeSentenceDisplay
                  sentence={exercise.content.sentence}
                  filledValue={userAnswer}
                />
              </div>

              {exercise.content.hint && (
                <div>
                  {!showHint ? (
                    <button
                      type="button"
                      onClick={() => setShowHint(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#4338ca] hover:underline cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      Hiện gợi ý ngữ pháp
                    </button>
                  ) : (
                    <div className="rounded-xl bg-[#fffbeb] border border-[#fde68a] px-3.5 py-2 text-xs font-semibold text-[#92400e]">
                      💡 Gợi ý: {exercise.content.hint}
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-xs font-extrabold text-[#475569] mb-1.5">
                  Từ / cụm từ điền vào chỗ trống:
                </label>
                <input
                  type="text"
                  disabled={Boolean(result)}
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder="Nhập từ hoặc cụm từ cần điền..."
                  autoFocus
                  className="w-full bg-white text-[#1e1b4b] placeholder:text-[#94a3b8] border-2 border-[#e6e6ed] rounded-2xl px-4 py-3 text-sm font-bold outline-none focus:border-[#6366f1] disabled:bg-[#f8fafc]"
                />
              </div>
            </div>
          )}

          {/* 3. Transformation */}
          {exercise.type === "transformation" && (
            <div className="space-y-3">
              <div className="rounded-2xl border-2 border-[#e6e6ed] bg-[#f8fafc] p-4 space-y-2">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748b]">
                  Câu gốc
                </div>
                <p className="text-base font-bold text-[#1e1b4b] leading-relaxed">
                  {exercise.content.prompt}
                </p>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#fffbeb] border border-[#fde68a] text-xs font-extrabold text-[#b45309]">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>Yêu cầu: {exercise.content.instruction}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-[#475569] mb-1.5">
                  Câu viết lại của bạn:
                </label>
                <textarea
                  rows={3}
                  disabled={Boolean(result)}
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder="Viết lại câu hoàn chỉnh theo đúng yêu cầu..."
                  className="w-full bg-white text-[#1e1b4b] placeholder:text-[#94a3b8] border-2 border-[#e6e6ed] rounded-2xl px-4 py-3 text-sm font-semibold outline-none focus:border-[#6366f1] disabled:bg-[#f8fafc]"
                />
              </div>
            </div>
          )}

          {/* 4. Multiple Choice */}
          {exercise.type === "multiple_choice" && (
            <div className="space-y-3">
              <p className="text-base font-bold text-[#1e1b4b] leading-relaxed">
                {exercise.content.question}
              </p>
              <div className="space-y-2.5">
                {(exercise.content.options || []).map((opt, idx) => {
                  const letter = String.fromCharCode(65 + idx);
                  const isSelected = userAnswer === String(idx);
                  const isCorrectOpt = result && result.correctAnswer === opt;
                  let cardClass = isSelected
                    ? "border-[#6366f1] bg-[#eef2ff] text-[#1e1b4b]"
                    : "border-[#e6e6ed] bg-white hover:border-[#c7d2fe] text-[#1e1b4b]";
                  if (result) {
                    if (isCorrectOpt) {
                      cardClass = "border-[#10b981] bg-[#ecfdf5] text-[#047857]";
                    } else if (isSelected && !result.isCorrect) {
                      cardClass = "border-[#f43f5e] bg-[#fff1f2] text-[#be123c]";
                    } else {
                      cardClass = "border-[#e6e6ed] bg-[#fafafc] text-[#64748b] opacity-75";
                    }
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={Boolean(result)}
                      onClick={() => setUserAnswer(String(idx))}
                      className={`w-full text-left flex items-center gap-3 p-3.5 rounded-2xl border-2 transition-all cursor-pointer disabled:cursor-default ${cardClass}`}
                    >
                      <span
                        className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                          isSelected || isCorrectOpt
                            ? "bg-[#6366f1] text-white"
                            : "bg-[#f1f1f6] text-[#475569]"
                        }`}
                      >
                        {letter}
                      </span>
                      <span className="text-sm font-bold flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Feedback Result */}
          {result && (
            <div
              className={`rounded-2xl border-2 p-4 space-y-2 ${
                result.isCorrect
                  ? "bg-[#ecfdf5] border-[#6ee7b7]"
                  : "bg-[#fff1f2] border-[#fda4af]"
              }`}
            >
              <div className="flex items-center gap-2">
                {result.isCorrect ? (
                  <CheckCircle className="w-5 h-5 text-[#059669] shrink-0" />
                ) : (
                  <XCircle className="w-5 h-5 text-[#e11d48] shrink-0" />
                )}
                <span
                  className={`font-black text-sm ${
                    result.isCorrect ? "text-[#047857]" : "text-[#be123c]"
                  }`}
                >
                  {result.isCorrect ? "Chính xác!" : "Chưa chính xác"}
                </span>
              </div>

              {!result.isCorrect && result.correctAnswer && (
                <div className="rounded-xl bg-white/80 border border-[#fecdd3] px-3 py-2 text-xs text-[#1e1b4b]">
                  <span className="font-bold text-[#64748b]">Đáp án chuẩn: </span>
                  <strong className="text-[#047857]">{result.correctAnswer}</strong>
                </div>
              )}

              {result.explanation && (
                <p className="text-xs font-semibold text-[#334155] leading-relaxed">
                  💡 {result.explanation}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-bold text-[#64748b]">
                {typeof result.srInterval === "number" && (
                  <span>
                    🗓️ Lịch ôn SM-2: sau <strong>{result.srInterval} ngày</strong>
                  </span>
                )}
                {result.proficiency && (
                  <span>
                    · Mức độ:{" "}
                    <strong className="text-[#4338ca]">
                      {PROFICIENCY_VI[result.proficiency] || result.proficiency}
                    </strong>
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="pt-1">
            {!result ? (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!String(userAnswer ?? "").trim() || submitting}
                className="w-full py-3 rounded-2xl bg-[#6366f1] text-white font-extrabold uppercase tracking-wide text-sm shadow-[0_4px_0_#4338ca] hover:brightness-110 active:translate-y-[2px] transition disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Đang chấm..." : "Kiểm tra đáp án"}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="w-full py-3 rounded-2xl bg-[#10b981] text-white font-extrabold uppercase tracking-wide text-sm shadow-[0_4px_0_#047857] hover:brightness-105 active:translate-y-[2px] transition cursor-pointer"
              >
                {queueIndex < queue.length - 1 ? "Câu tiếp theo →" : "Xem tổng kết →"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GrammarPractice;
