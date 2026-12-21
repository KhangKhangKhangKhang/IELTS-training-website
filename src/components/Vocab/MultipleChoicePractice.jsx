import React, { useState, useEffect, useReducer, memo } from "react";
import { getDailyVocabAPI, completeDailyVocabAPI } from "@/services/apiVocab";
import { useAuth } from "@/context/authContext";
import { ArrowRight, Check, X } from "lucide-react";
import TextToSpeech from "@/components/common/TextToSpeech";
import VocabImage from "./VocabImage";
import {
  buildVocabMultipleChoiceOptions,
  maskTargetWordInExample,
} from "@/lib/vocabPractice";

const initialState = {
  currentIndex: 0,
  selectedAnswer: null,
  showResult: false,
  answers: {},
  correctCount: 0,
};

function reducer(state, action) {
  switch (action.type) {
    case "SELECT":
      return {
        ...state,
        selectedAnswer: action.option,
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
        selectedAnswer: null,
        showResult: false,
      };
    default:
      return state;
  }
}

const MultipleChoicePractice = ({
  count = 20,
  vocabList: externalVocabList,
  onComplete,
}) => {
  const { user } = useAuth();
  const [vocabList, setVocabList] = useState([]);
  const [state, dispatch] = useReducer(reducer, initialState);
  const { currentIndex, selectedAnswer, showResult, answers, correctCount } = state;
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [summary, setSummary] = useState(null);
  const [completionPayload, setCompletionPayload] = useState(null);

  const buildOptionsList = (rawList) => {
    const validList = (rawList || []).filter((w) => w && w.idVocab && w.word);
    return validList.map((word, idx) => ({
      ...word,
      options: buildVocabMultipleChoiceOptions(validList, idx),
    }));
  };

  useEffect(() => {
    if (Array.isArray(externalVocabList) && externalVocabList.length > 0) {
      setVocabList(buildOptionsList(externalVocabList));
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
      setVocabList(buildOptionsList(list));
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
      console.error("[MultipleChoice] Failed to complete daily vocab:", err);
      setSummary(fallbackSummary);
      setCompletionPayload({ summary: fallbackSummary });
      setIsCompleted(true);
      onComplete?.({ summary: fallbackSummary });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelect = (option) => {
    if (showResult || submitting) return;

    const current = vocabList[currentIndex];
    if (!current) return;
    const isCorrect = option === current.word.trim();
    const quality = isCorrect ? 5 : 1;

    dispatch({
      type: "SELECT",
      option,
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

  if (loading) {
    return (
      <div className="p-6 text-center text-sm font-bold text-[#64748b]">
        Đang tải câu hỏi trắc nghiệm...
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
  const maskedExample = current?.example
    ? maskTargetWordInExample(current.example, current.word)
    : "";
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
              📝 Chọn từ tiếng Anh đúng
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
            <div className="space-y-1.5 flex-1 min-w-0">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748b]">
                Nghĩa tiếng Việt
              </div>
              <p className="text-xl font-black text-[#1e1b4b] leading-snug">
                {current.meaning}
              </p>
            </div>
          </div>

          {maskedExample && (
            <div className="rounded-2xl border border-[#e0e7ff] bg-[#f8fafc] p-3.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6366f1] mb-1">
                Ngữ cảnh sử dụng
              </div>
              <p className="text-sm text-[#334155] font-medium italic leading-relaxed">
                “{showResult ? current.example : maskedExample}”
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {current.options?.map((option, idx) => {
              const letter = String.fromCharCode(65 + idx);
              const isCorrectOption = option === current.word.trim();
              const isChosen = option === selectedAnswer;
              let buttonClass =
                "bg-white hover:border-[#6366f1] hover:bg-[#f8faff] border-[#e6e6ed] text-[#1e1b4b]";
              if (showResult) {
                if (isCorrectOption) {
                  buttonClass =
                    "bg-[#ecfdf5] border-[#10b981] text-[#047857]";
                } else if (isChosen) {
                  buttonClass =
                    "bg-[#fff1f2] border-[#f43f5e] text-[#be123c]";
                } else {
                  buttonClass =
                    "bg-[#fafafc] border-[#e6e6ed] text-[#94a3b8] opacity-75";
                }
              }

              return (
                <button
                  key={`${option}-${idx}`}
                  type="button"
                  onClick={() => handleSelect(option)}
                  disabled={showResult}
                  className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 text-left font-bold transition-all cursor-pointer disabled:cursor-default ${buttonClass}`}
                >
                  <span
                    className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                      showResult && isCorrectOption
                        ? "bg-[#10b981] text-white"
                        : showResult && isChosen
                          ? "bg-[#f43f5e] text-white"
                          : "bg-[#f1f1f6] text-[#475569]"
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="text-sm font-extrabold flex-1">{option}</span>
                </button>
              );
            })}
          </div>

          {showResult && (
            <div
              className={`p-4 rounded-2xl border-2 flex items-center justify-between gap-3 flex-wrap ${
                currentAnswer?.isCorrect
                  ? "bg-[#ecfdf5] border-[#6ee7b7]"
                  : "bg-[#fff1f2] border-[#fda4af]"
              }`}
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  {currentAnswer?.isCorrect ? (
                    <Check className="w-4 h-4 text-[#059669]" />
                  ) : (
                    <X className="w-4 h-4 text-[#e11d48]" />
                  )}
                  <span
                    className={`font-black text-sm ${
                      currentAnswer?.isCorrect ? "text-[#047857]" : "text-[#be123c]"
                    }`}
                  >
                    {currentAnswer?.isCorrect ? "Chính xác!" : "Chưa chính xác"}
                  </span>
                </div>
                <div className="text-xs font-bold text-[#1e1b4b]">
                  {current.word}
                  {current.phonetic && (
                    <span className="font-semibold text-[#64748b] ml-1.5">
                      /{current.phonetic.replace(/^\/|\/$/g, "")}/
                    </span>
                  )}
                </div>
              </div>
              <TextToSpeech text={current.word} size="small" />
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
    </div>
  );
};

export default memo(MultipleChoicePractice);
