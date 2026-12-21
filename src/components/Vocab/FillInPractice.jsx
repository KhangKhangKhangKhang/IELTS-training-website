import React, { useState, useEffect, useReducer, memo } from "react";
import { getDailyVocabAPI, completeDailyVocabAPI } from "@/services/apiVocab";
import { useAuth } from "@/context/authContext";
import { Check, X, ArrowRight, Lightbulb, Star } from "lucide-react";
import SaveWordModal from "./SaveWordModal";
import VocabImage from "./VocabImage";
import TextToSpeech from "@/components/common/TextToSpeech";
import {
  buildFirstLetterBlank,
  buildWordHint,
  isVocabAnswerMatch,
  maskTargetWordInExample,
} from "@/lib/vocabPractice";

const initialState = {
  currentIndex: 0,
  userAnswer: "",
  showResult: false,
  showHint: false,
  answers: {},
  correctCount: 0,
};

function reducer(state, action) {
  switch (action.type) {
    case "SET_ANSWER":
      return { ...state, userAnswer: action.value };
    case "SHOW_HINT":
      return { ...state, showHint: true };
    case "SUBMIT":
      return {
        ...state,
        showResult: true,
        answers: {
          ...state.answers,
          [action.idVocab]: { isCorrect: action.isCorrect, quality: action.quality },
        },
        correctCount: state.correctCount + (action.isCorrect ? 1 : 0),
      };
    case "NEXT":
      return {
        ...state,
        currentIndex: state.currentIndex + 1,
        userAnswer: "",
        showResult: false,
        showHint: false,
      };
    default:
      return state;
  }
}

const FillInPractice = ({ count = 20, vocabList: externalVocabList, onComplete }) => {
  const { user } = useAuth();
  const [vocabList, setVocabList] = useState([]);
  const [state, dispatch] = useReducer(reducer, initialState);
  const { currentIndex, userAnswer, showResult, showHint, answers, correctCount } = state;
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [summary, setSummary] = useState(null);
  const [completionPayload, setCompletionPayload] = useState(null);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [currentWordForSave, setCurrentWordForSave] = useState(null);

  useEffect(() => {
    if (Array.isArray(externalVocabList) && externalVocabList.length > 0) {
      setVocabList(externalVocabList.filter((w) => w && w.idVocab));
      setLoading(false);
      return;
    }
    loadVocab();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalVocabList]);

  const loadVocab = async () => {
    try {
      const data = await getDailyVocabAPI(user?.idUser, count);
      const list = Array.isArray(data) ? data : (data?.data ?? []);
      setVocabList(list.filter((w) => w && w.idVocab));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const finalizeSession = async (finalAnswersMap) => {
    const answerList = Object.entries(finalAnswersMap).map(([vocabId, entry]) => ({
      vocabId,
      isCorrect: Boolean(entry?.isCorrect),
    }));
    const totalCorrect = answerList.filter((a) => a.isCorrect).length;
    const total = answerList.length || vocabList.length;
    const accuracy = total > 0 ? Math.round((totalCorrect / total) * 100) : 0;
    const fallbackSummary = {
      correct: totalCorrect,
      incorrect: Math.max(0, total - totalCorrect),
      total,
      accuracy,
      passed: total >= 5 && accuracy >= 60,
      minAccuracy: 60,
      minWords: 5,
    };

    try {
      setSubmitting(true);
      if (user?.idUser && answerList.length > 0) {
        const res = await completeDailyVocabAPI(user.idUser, answerList);
        const mergedSummary = res?.summary || fallbackSummary;
        setSummary(mergedSummary);
        setCompletionPayload(res || { summary: mergedSummary });
        onComplete?.(res || { summary: mergedSummary });
      } else {
        setSummary(fallbackSummary);
        setCompletionPayload({ summary: fallbackSummary });
        onComplete?.({ summary: fallbackSummary });
      }
      setIsCompleted(true);
    } catch (err) {
      console.error("[FillIn] Failed to complete daily vocab:", err);
      setSummary(fallbackSummary);
      setCompletionPayload({ summary: fallbackSummary });
      setIsCompleted(true);
      onComplete?.({ summary: fallbackSummary });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = () => {
    const current = vocabList[currentIndex];
    if (!current || submitting || showResult) return;
    if (!userAnswer.trim()) return;

    const isCorrect = isVocabAnswerMatch(userAnswer, current.word);
    const quality = isCorrect ? (showHint ? 4 : 5) : 1;

    dispatch({
      type: "SUBMIT",
      idVocab: current.idVocab,
      isCorrect,
      quality,
    });
  };

  const handleNext = () => {
    if (currentIndex < vocabList.length - 1) {
      dispatch({ type: "NEXT" });
    } else if (!isCompleted && !submitting) {
      void finalizeSession(answers);
    }
  };

  const handleOpenSaveModal = () => {
    setCurrentWordForSave(vocabList[currentIndex]);
    setShowSaveModal(true);
  };

  if (loading) {
    return (
      <div className="p-6 text-center text-sm font-bold text-[#64748b]">
        Đang tải bài tập từ vựng...
      </div>
    );
  }

  if (isCompleted) {
    return (
      <div className="p-6 text-center bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_4px_0_#e6e6ed]">
        <h2 className="text-2xl font-black text-[#1e1b4b] mb-2">Hoàn thành!</h2>
        <p className="text-base font-bold text-[#4338ca]">
          {summary?.correct || 0}/{summary?.total || vocabList.length} câu đúng
        </p>
        <button
          type="button"
          onClick={() => onComplete?.(completionPayload || summary)}
          className="mt-4 px-6 py-2.5 bg-[#6366f1] text-white font-extrabold rounded-2xl shadow-[0_3px_0_#4338ca] hover:brightness-110 cursor-pointer"
        >
          Tiếp tục
        </button>
      </div>
    );
  }

  const current = vocabList[currentIndex];
  const progress = Object.keys(answers).length;
  const currentAnswer = answers[current?.idVocab];
  const firstLetterBlank = current?.word
    ? buildFirstLetterBlank(current.word)
    : "";
  const maskedExample = current?.example
    ? maskTargetWordInExample(current.example, current.word, {
        replacement: firstLetterBlank,
      })
    : "";
  const wordHint = current?.word ? buildWordHint(current.word) : "";
  const isLast = currentIndex === vocabList.length - 1;

  return (
    <div className="space-y-4 [color-scheme:light]">
      {/* Progress */}
      <div className="bg-white rounded-2xl border-2 border-[#e6e6ed] p-3.5">
        <div className="flex justify-between text-xs font-extrabold text-[#64748b] mb-1.5">
          <span>
            Câu {Math.min(currentIndex + 1, vocabList.length)} / {vocabList.length} · Đúng{" "}
            <strong className="text-[#047857]">{correctCount}</strong>
          </span>
          <span className="text-[#4338ca]">
            {vocabList.length ? Math.round((progress / vocabList.length) * 100) : 0}%
          </span>
        </div>
        <div className="w-full bg-[#f1f1f6] rounded-full h-2.5 overflow-hidden">
          <div
            className="bg-gradient-to-r from-[#6366f1] to-[#a855f7] h-full rounded-full transition-all"
            style={{
              width: `${vocabList.length ? (progress / vocabList.length) * 100 : 0}%`,
            }}
          />
        </div>
      </div>

      {/* Question Card */}
      {current && (
        <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_4px_0_#e6e6ed] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-xl bg-[#eef2ff] text-[#4338ca] text-xs font-extrabold">
              ✏️ Điền từ tiếng Anh
            </span>
            {current.wordType && (
              <span className="px-2.5 py-0.5 rounded-lg bg-[#f1f5f9] text-[#475569] text-[11px] font-bold">
                {current.wordType}
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            {current.imageUrl && (
              <VocabImage
                src={current.imageUrl}
                word={current.word}
                size="md"
                className="!w-24 !h-24 shadow-xs"
                showPlaceholder={false}
              />
            )}
            <div className="space-y-2 flex-1 min-w-0">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748b]">
                Nghĩa tiếng Việt
              </div>
              <p className="text-xl font-black text-[#1e1b4b] leading-snug">
                {current.meaning}
              </p>
            </div>
          </div>

          {maskedExample ? (
            <div className="rounded-2xl border border-[#e0e7ff] bg-[#f8fafc] p-3.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6366f1] mb-1">
                Ngữ cảnh (chữ cái đầu &amp; độ dài từ đã gợi mở)
              </div>
              <p className="text-sm text-[#334155] font-medium italic leading-relaxed">
                “{showResult ? current.example : maskedExample}”
              </p>
            </div>
          ) : (
            !showResult &&
            firstLetterBlank && (
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#eef2ff] border border-[#c7d2fe] px-3 py-1.5 text-xs font-mono font-bold text-[#4338ca]">
                <span>Khung từ:</span>
                <span>{firstLetterBlank}</span>
              </div>
            )
          )}

          {!showResult && wordHint && (
            <div>
              {!showHint ? (
                <button
                  type="button"
                  onClick={() => dispatch({ type: "SHOW_HINT" })}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#4338ca] hover:underline cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  Gợi ý thêm (mở chữ cái cuối)
                </button>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-xl bg-[#fffbeb] border border-[#fde68a] px-3 py-1.5 text-xs font-mono font-bold text-[#92400e]">
                  <span>💡</span>
                  <span>{wordHint}</span>
                </div>
              )}
            </div>
          )}

          {showResult ? (
            <div
              className={`p-4 rounded-2xl border-2 space-y-2.5 ${
                currentAnswer?.isCorrect
                  ? "bg-[#ecfdf5] border-[#6ee7b7]"
                  : "bg-[#fff1f2] border-[#fda4af]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {currentAnswer?.isCorrect ? (
                    <Check className="text-[#059669]" size={22} />
                  ) : (
                    <X className="text-[#e11d48]" size={22} />
                  )}
                  <span
                    className={`font-black text-sm ${
                      currentAnswer?.isCorrect ? "text-[#047857]" : "text-[#be123c]"
                    }`}
                  >
                    {currentAnswer?.isCorrect ? "Chính xác!" : "Chưa chính xác"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <TextToSpeech text={current.word} size="small" />
                  <button
                    type="button"
                    onClick={handleOpenSaveModal}
                    className="p-1.5 bg-white hover:bg-[#fef3c7] rounded-xl border border-[#e6e6ed] text-[#64748b] hover:text-[#d97706] cursor-pointer"
                    title="Lưu từ vào sổ tay"
                  >
                    <Star size={16} />
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-white/85 border border-[#e6e6ed] px-3.5 py-2.5 flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <span className="text-xs font-bold text-[#64748b]">Từ đúng: </span>
                  <strong className="text-base font-black text-[#1e1b4b]">
                    {current.word}
                  </strong>
                  {current.phonetic && (
                    <span className="text-xs font-semibold text-[#64748b] ml-2">
                      /{current.phonetic.replace(/^\/|\/$/g, "")}/
                    </span>
                  )}
                </div>
                {!currentAnswer?.isCorrect && (
                  <span className="text-xs font-semibold text-[#be123c]">
                    Bạn nhập: <span className="line-through">{userAnswer}</span>
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                type="text"
                value={userAnswer}
                onChange={(e) =>
                  dispatch({ type: "SET_ANSWER", value: e.target.value })
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" && userAnswer.trim()) {
                    e.preventDefault();
                    handleSubmit();
                  }
                }}
                className="flex-1 px-4 py-3 bg-white text-[#1e1b4b] placeholder:text-[#94a3b8] font-bold text-sm border-2 border-[#e6e6ed] rounded-2xl focus:border-[#6366f1] outline-none"
                placeholder="Gõ từ tiếng Anh tương ứng..."
                autoFocus
              />
              <button
                type="button"
                disabled={!userAnswer.trim() || submitting}
                onClick={handleSubmit}
                className="px-5 py-3 bg-[#6366f1] text-white font-extrabold text-xs uppercase tracking-wide rounded-2xl shadow-[0_3px_0_#4338ca] hover:brightness-110 transition disabled:opacity-50 cursor-pointer shrink-0"
              >
                Kiểm tra
              </button>
            </div>
          )}
        </div>
      )}

      {/* Next Button */}
      {showResult && (
        <button
          type="button"
          disabled={submitting}
          onClick={handleNext}
          className="w-full py-3 bg-[#10b981] text-white font-extrabold uppercase tracking-wide text-sm rounded-2xl shadow-[0_4px_0_#047857] hover:brightness-105 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
        >
          {submitting
            ? "Đang lưu kết quả..."
            : isLast
              ? "Hoàn thành & Xem kết quả"
              : "Từ tiếp theo"}
          <ArrowRight size={18} />
        </button>
      )}

      <SaveWordModal
        isOpen={showSaveModal}
        onClose={() => setShowSaveModal(false)}
        wordData={currentWordForSave}
      />
    </div>
  );
};

export default memo(FillInPractice);
