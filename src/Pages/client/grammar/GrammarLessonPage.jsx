import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Spin } from "antd";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BookOpen,
  CheckCircle2,
  Play,
  Sparkles,
  XCircle,
} from "lucide-react";
import { getGrammarDetailAPI } from "@/services/apiGrammar";
import {
  normalizeLessonPayload,
  parseExplanationBlocks,
} from "@/lib/grammarLesson";

const LEVEL_META = {
  A2: { tone: "bg-[#d1fae5] text-[#047857]", label: "A2 · Cơ bản" },
  B1: { tone: "bg-[#cffafe] text-[#0e7490]", label: "B1 · Trung cấp" },
  B2: { tone: "bg-[#eef2ff] text-[#4338ca]", label: "B2 · Cao cấp" },
  C1: { tone: "bg-[#fef3c7] text-[#b45309]", label: "C1 · Nâng cao" },
  C2: { tone: "bg-[#fff1f2] text-[#e11d48]", label: "C2 · Thành thạo" },
};

const PROFICIENCY_META = {
  MASTERED: {
    tone: "bg-emerald-400/20 text-emerald-100 border border-emerald-300/40",
    label: "✓ Đã thuộc",
  },
  STRONG: {
    tone: "bg-cyan-400/20 text-cyan-100 border border-cyan-300/40",
    label: "Tốt",
  },
  MEDIUM: {
    tone: "bg-amber-400/20 text-amber-100 border border-amber-300/40",
    label: "Đang học",
  },
  WEAK: {
    tone: "bg-rose-400/20 text-rose-100 border border-rose-300/40",
    label: "Cần cải thiện",
  },
  UNKNOWN: {
    tone: "bg-white/15 text-white/90 border border-white/25",
    label: "Chưa luyện tập",
  },
};

const GrammarLessonPage = () => {
  const { idGrammar } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const basePath = location.pathname.startsWith("/teacher")
    ? "/teacher/grammar"
    : "/grammar";

  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getGrammarDetailAPI(idGrammar);
        const normalized = normalizeLessonPayload(res);
        if (!cancelled) {
          if (!normalized) {
            setLesson(null);
            setError("Không tìm thấy bài học ngữ pháp.");
          } else {
            setLesson(normalized);
          }
        }
      } catch (err) {
        if (!cancelled) {
          const status = err?.response?.status;
          setError(
            status === 404
              ? "Không tìm thấy bài học ngữ pháp này."
              : "Không thể tải nội dung bài học. Vui lòng thử lại sau."
          );
          setLesson(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [idGrammar]);

  const explanationBlocks = useMemo(
    () => parseExplanationBlocks(lesson?.explanation || ""),
    [lesson?.explanation]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#fafafc] flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  if (error || !lesson) {
    return (
      <div className="min-h-screen bg-[#fafafc] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-8 text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-[#eef2ff] text-[#6366f1] flex items-center justify-center">
            <BookOpen size={28} />
          </div>
          <h1
            className="text-xl font-black text-[#1e1b4b] mb-2"
            style={{ fontFamily: "Nunito" }}
          >
            {error || "Không tìm thấy bài học"}
          </h1>
          <p className="text-sm text-[#64748b] mb-6">
            Chủ điểm bạn đang tìm có thể đã bị xóa hoặc đường dẫn không đúng.
          </p>
          <button
            onClick={() => navigate(basePath)}
            className="inline-flex items-center gap-2 bg-[#6366f1] text-white px-5 py-2.5 rounded-2xl font-extrabold uppercase tracking-wide text-xs shadow-[0_4px_0_#4338ca] hover:brightness-110 active:translate-y-[2px] active:shadow-[0_2px_0_#4338ca] transition-all"
          >
            <ArrowLeft size={16} />
            Quay lại danh sách Ngữ pháp
          </button>
        </div>
      </div>
    );
  }

  const levelInfo = LEVEL_META[lesson.cefr] || {
    tone: "bg-[#eef2ff] text-[#4338ca]",
    label: lesson.cefr,
  };
  const profInfo =
    PROFICIENCY_META[lesson.progress.proficiency] || PROFICIENCY_META.UNKNOWN;
  const hasExercises = lesson.exerciseCount > 0;
  const practicePath = `${basePath}/${lesson.idGrammar}/practice`;

  return (
    <div className="min-h-screen w-full bg-[#fafafc] text-[#1e1b4b]">
      <main className="max-w-4xl mx-auto px-5 py-6 space-y-6">
        {/* Top Navigation */}
        <div>
          <button
            onClick={() => navigate(basePath)}
            className="inline-flex items-center gap-2 text-sm font-extrabold text-[#4338ca] hover:text-[#312e81] transition-colors"
          >
            <ArrowLeft size={18} />
            Quay lại danh sách Ngữ pháp
          </button>
        </div>

        {/* Hero Lesson Header */}
        <section className="relative bg-gradient-to-br from-[#1e1b4b] via-[#312e81] to-[#4338ca] rounded-3xl p-7 text-white shadow-[0_4px_0_#0b0a1f] overflow-hidden">
          <div className="absolute -top-12 -right-12 w-56 h-56 bg-[#a855f7]/30 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 w-44 h-44 bg-[#fb7185]/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wide ${levelInfo.tone}`}
              >
                {levelInfo.label}
              </span>
              <span
                className={`px-3 py-1 rounded-full text-xs font-extrabold ${profInfo.tone}`}
              >
                {profInfo.label}
              </span>
            </div>

            <h1
              className="text-3xl font-black leading-tight"
              style={{ fontFamily: "Nunito" }}
            >
              {lesson.title}
            </h1>

            {/* Progress & quick stats */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/90">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen size={15} />
                <strong>{lesson.exerciseCount}</strong> bài tập
              </span>
              {lesson.progress.totalAttempts > 0 && (
                <>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 size={15} />
                    Độ chính xác: <strong>{lesson.progress.accuracy}%</strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles size={15} />
                    Tiến độ: <strong>{lesson.progress.percentage}%</strong>
                  </span>
                </>
              )}
            </div>

            {lesson.progress.percentage > 0 && (
              <div className="max-w-md h-2.5 bg-slate-900/25 ring-1 ring-inset ring-white/20 rounded-full overflow-hidden p-[2px]">
                <div
                  className="h-full bg-gradient-to-r from-[#34d399] to-[#a7f3d0] rounded-full transition-all"
                  style={{ width: `${lesson.progress.percentage}%` }}
                />
              </div>
            )}

            {/* Primary CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => hasExercises && navigate(practicePath)}
                disabled={!hasExercises}
                className={`inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-extrabold uppercase tracking-wide text-sm transition-all ${
                  hasExercises
                    ? "bg-white text-[#4338ca] shadow-[0_4px_0_rgba(0,0,0,0.25)] hover:brightness-95 active:translate-y-[2px] active:shadow-[0_2px_0_rgba(0,0,0,0.25)]"
                    : "bg-white/20 text-white/70 cursor-not-allowed"
                }`}
              >
                <Play size={16} />
                {hasExercises
                  ? lesson.progress.totalAttempts > 0
                    ? "Tiếp tục luyện tập"
                    : "Luyện tập ngay"
                  : "Chưa có bài tập cho chủ điểm này"}
              </button>

              {lesson.dueCount > 0 && (
                <button
                  onClick={() => navigate(`${practicePath}?mode=due`)}
                  className="inline-flex items-center gap-2 bg-[#f59e0b] text-white px-5 py-3 rounded-2xl font-extrabold uppercase tracking-wide text-sm shadow-[0_4px_0_#b45309] hover:brightness-110 active:translate-y-[2px] active:shadow-[0_2px_0_#b45309] transition-all"
                >
                  <Bell size={16} />
                  Ôn {lesson.dueCount} bài đến hạn
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Section 1: Core Theory */}
        <section className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-6 md:p-7">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-10 h-10 rounded-2xl bg-[#eef2ff] text-[#6366f1] flex items-center justify-center">
              <BookOpen size={20} />
            </div>
            <div>
              <h2
                className="text-xl font-black text-[#1e1b4b]"
                style={{ fontFamily: "Nunito" }}
              >
                Lý thuyết trọng tâm
              </h2>
              <p className="text-xs text-[#64748b]">
                Nắm chắc quy tắc và cách ứng dụng trong IELTS Writing & Speaking
              </p>
            </div>
          </div>

          {explanationBlocks.length > 0 ? (
            <div className="space-y-4 text-[15px] leading-relaxed text-[#334155]">
              {explanationBlocks.map((block, idx) =>
                block.type === "list" ? (
                  <ul
                    key={idx}
                    className="space-y-2.5 bg-[#f8fafc] rounded-2xl p-4 border border-[#e2e8f0]"
                  >
                    {block.items.map((item, itemIdx) => (
                      <li key={itemIdx} className="flex items-start gap-2.5">
                        <span className="mt-2 w-2 h-2 rounded-full bg-[#6366f1] shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p key={idx} className="whitespace-pre-line">
                    {block.text}
                  </p>
                )
              )}
            </div>
          ) : (
            <p className="text-sm text-[#64748b] italic">
              Nội dung lý thuyết đang được cập nhật.
            </p>
          )}
        </section>

        {/* Section 2: Examples */}
        {lesson.examples.length > 0 && (
          <section className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-6 md:p-7">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-[#cffafe] text-[#0891b2] flex items-center justify-center">
                <Sparkles size={20} />
              </div>
              <div>
                <h2
                  className="text-xl font-black text-[#1e1b4b]"
                  style={{ fontFamily: "Nunito" }}
                >
                  Ví dụ minh họa
                </h2>
                <p className="text-xs text-[#64748b]">
                  Các câu mẫu học thuật áp dụng trực tiếp vào bài thi IELTS
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {lesson.examples.map((ex, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-[#f8fafc] border border-[#e2e8f0] p-4"
                >
                  <p className="font-bold text-[#1e1b4b] text-[15px] leading-snug">
                    “{ex.sentence}”
                  </p>
                  {ex.note && (
                    <p className="text-xs text-[#64748b] mt-1.5 leading-relaxed">
                      💡 {ex.note}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Section 3: Common Mistakes */}
        {lesson.commonMistakes.length > 0 && (
          <section className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-6 md:p-7">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-[#fff1f2] text-[#e11d48] flex items-center justify-center">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h2
                  className="text-xl font-black text-[#1e1b4b]"
                  style={{ fontFamily: "Nunito" }}
                >
                  Lỗi sai thường gặp
                </h2>
                <p className="text-xs text-[#64748b]">
                  Tránh những lỗi dễ mất điểm Grammatical Accuracy
                </p>
              </div>
            </div>

            <div className="space-y-3.5">
              {lesson.commonMistakes.map((m, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-[#e2e8f0] overflow-hidden"
                >
                  <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#e2e8f0]">
                    <div className="p-4 bg-[#fff1f2]/70">
                      <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#be123c] mb-1">
                        <XCircle size={14} />
                        Câu sai
                      </div>
                      <p className="text-sm text-[#9f1239] line-through">
                        {m.wrong}
                      </p>
                    </div>
                    <div className="p-4 bg-[#ecfdf5]/70">
                      <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#047857] mb-1">
                        <CheckCircle2 size={14} />
                        Cách sửa đúng
                      </div>
                      <p className="text-sm font-semibold text-[#065f46]">
                        {m.right}
                      </p>
                    </div>
                  </div>
                  {m.explanation && (
                    <div className="px-4 py-2.5 bg-[#f8fafc] border-t border-[#e2e8f0] text-xs text-[#475569]">
                      👉 {m.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Bottom Practice CTA */}
        <section className="bg-gradient-to-br from-[#eef2ff] via-white to-[#f3e8ff] rounded-3xl border-2 border-[#6366f1]/30 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6366f1] mb-1">
              Sẵn sàng áp dụng?
            </div>
            <h3
              className="text-lg font-black text-[#1e1b4b]"
              style={{ fontFamily: "Nunito" }}
            >
              {hasExercises
                ? `Thực hành ngay với ${lesson.exerciseCount} bài tập của chủ điểm này`
                : "Chủ điểm này hiện chưa có bài tập thực hành"}
            </h3>
            <p className="text-xs text-[#64748b] mt-0.5">
              {hasExercises
                ? "Hệ thống tự động chấm điểm và lên lịch ôn tập lặp lại ngắt quãng (SM-2)."
                : "Bạn có thể quay lại danh sách để học các chủ điểm khác."}
            </p>
          </div>
          <button
            onClick={() => hasExercises && navigate(practicePath)}
            disabled={!hasExercises}
            className={`shrink-0 inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-extrabold uppercase tracking-wide text-sm transition-all ${
              hasExercises
                ? "bg-[#6366f1] text-white shadow-[0_4px_0_#4338ca] hover:brightness-110 active:translate-y-[2px] active:shadow-[0_2px_0_#4338ca]"
                : "bg-slate-200 text-slate-500 cursor-not-allowed"
            }`}
          >
            <Play size={16} />
            Bắt đầu luyện tập
          </button>
        </section>
      </main>
    </div>
  );
};

export default GrammarLessonPage;
