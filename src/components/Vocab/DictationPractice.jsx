import React, { useState, useEffect, useReducer, useCallback, useRef, memo } from "react";
import {
  CheckCircle,
  XCircle,
  ArrowRight,
  RotateCcw,
  Award,
  Lightbulb,
  Volume2,
  Turtle,
  BookOpen,
  Headphones,
} from "lucide-react";
import { useAuth } from "../../context/authContext";
import {
  getRandomWordsAPI,
  submitPracticeAPI,
} from "../../services/apiVocab";
import {
  buildSpellingDiff,
  buildWordHint,
  isVocabAnswerMatch,
  maskTargetWordInExample,
} from "../../lib/vocabPractice";

const initialState = {
  vocabList: [],
  currentIndex: 0,
  userInput: "",
  showFeedback: false,
  isCorrect: false,
  showHint: false,
  answers: [],
  result: null,
};

function reducer(state, action) {
  switch (action.type) {
    case "LOAD_SUCCESS":
      return { ...initialState, vocabList: action.payload };
    case "SET_INPUT":
      return { ...state, userInput: action.payload };
    case "TOGGLE_HINT":
      return { ...state, showHint: !state.showHint };
    case "SUBMIT_ANSWER": {
      const { isCorrect, answer } = action.payload;
      return {
        ...state,
        showFeedback: true,
        isCorrect,
        answers: [...state.answers, answer],
      };
    }
    case "NEXT_QUESTION":
      return {
        ...state,
        currentIndex: state.currentIndex + 1,
        userInput: "",
        showFeedback: false,
        showHint: false,
      };
    case "SET_RESULT":
      return { ...state, result: action.payload };
    case "RESET":
      return initialState;
    default:
      return state;
  }
}

function speakText(text, { lang = "en-GB", rate = 0.95, onStart, onEnd } = {}) {
  if (typeof window === "undefined" || !window.speechSynthesis || !text) {
    onEnd?.();
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = 1;
    utterance.volume = 1;

    const voices = window.speechSynthesis.getVoices?.() || [];
    const exactVoice = voices.find(
      (v) => v.lang && v.lang.toLowerCase() === lang.toLowerCase()
    );
    const fallbackVoice = voices.find(
      (v) => v.lang && v.lang.toLowerCase().startsWith("en")
    );
    if (exactVoice || fallbackVoice) {
      utterance.voice = exactVoice || fallbackVoice;
    }

    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    onEnd?.();
    return false;
  }
}

const DictationPractice = memo(function DictationPractice({
  count = 15,
  customWords = null,
  topicTitle = null,
  onComplete,
}) {
  const { user } = useAuth();
  const [state, dispatch] = useReducer(reducer, initialState);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [accent, setAccent] = useState("en-GB");
  const [speakingKind, setSpeakingKind] = useState(null); // "normal" | "slow" | "example" | null
  const inputRef = useRef(null);

  const speechSupported =
    typeof window !== "undefined" && Boolean(window.speechSynthesis);

  const loadPractice = useCallback(async () => {
    setLoading(true);
    dispatch({ type: "RESET" });
    try {
      if (Array.isArray(customWords) && customWords.length > 0) {
        const shuffled = [...customWords]
          .filter((w) => w?.word && String(w.word).trim().length > 0)
          .sort(() => Math.random() - 0.5)
          .slice(0, count);
        dispatch({ type: "LOAD_SUCCESS", payload: shuffled });
      } else if (user?.idUser) {
        const res = await getRandomWordsAPI(
          user.idUser,
          count,
          "dictation"
        );
        const words = res.data || [];
        dispatch({ type: "LOAD_SUCCESS", payload: words });
      }
    } catch (error) {
      console.error("Failed to load dictation practice:", error);
    } finally {
      setLoading(false);
    }
  }, [customWords, count, user?.idUser]);

  useEffect(() => {
    loadPractice();
    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [loadPractice]);

  const current = state.vocabList[state.currentIndex];

  const playAudio = useCallback(
    (kind = "normal") => {
      if (!current?.word) return;
      const textToSpeak =
        kind === "example" && current.example ? current.example : current.word;
      const rate = kind === "slow" ? 0.62 : 0.95;
      speakText(textToSpeak, {
        lang: accent,
        rate,
        onStart: () => setSpeakingKind(kind),
        onEnd: () => setSpeakingKind(null),
      });
    },
    [current?.word, current?.example, accent]
  );

  // Auto-play the target word once whenever moving to a new question
  useEffect(() => {
    if (loading || state.result || !current?.word || state.showFeedback) return;
    const timer = setTimeout(() => {
      playAudio("normal");
      inputRef.current?.focus();
    }, 300);
    return () => clearTimeout(timer);
  }, [loading, state.result, state.currentIndex, state.showFeedback, current?.word, playAudio]);

  // Keyboard shortcut: Ctrl+Space to replay word audio without leaving the input
  useEffect(() => {
    if (state.result || !current?.word) return undefined;
    const onKeyDown = (e) => {
      if (e.ctrlKey && e.code === "Space") {
        e.preventDefault();
        playAudio("normal");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [state.result, current?.word, playAudio]);

  const submitAll = async (allAnswers) => {
    setSubmitting(true);
    try {
      const submittable = allAnswers.filter((a) => Boolean(a.idVocab));
      if (user?.idUser && submittable.length > 0) {
        const res = await submitPracticeAPI(
          user.idUser,
          "dictation",
          submittable
        );
        dispatch({ type: "SET_RESULT", payload: res.data?.summary || res.summary });
      } else {
        const correct = allAnswers.filter((a) => a.isCorrect).length;
        dispatch({
          type: "SET_RESULT",
          payload: { correct, incorrect: allAnswers.length - correct, total: allAnswers.length },
        });
      }
    } catch (error) {
      console.error("Failed to submit dictation practice:", error);
      const correct = allAnswers.filter((a) => a.isCorrect).length;
      dispatch({
        type: "SET_RESULT",
        payload: { correct, incorrect: allAnswers.length - correct, total: allAnswers.length },
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (state.showFeedback || !current) return;
    if (!state.userInput.trim()) return;

    const correct = isVocabAnswerMatch(state.userInput, current.word);
    dispatch({
      type: "SUBMIT_ANSWER",
      payload: {
        isCorrect: correct,
        answer: {
          idVocab: current.idVocab,
          word: current.word,
          meaning: current.meaning,
          phonetic: current.phonetic,
          userAnswer: state.userInput.trim(),
          isCorrect: correct,
        },
      },
    });
  };

  const handleNext = () => {
    if (state.currentIndex + 1 < state.vocabList.length) {
      dispatch({ type: "NEXT_QUESTION" });
    } else {
      submitAll(state.answers);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#6366f1]" />
      </div>
    );
  }

  if (state.vocabList.length === 0) {
    return (
      <div className="max-w-xl mx-auto text-center py-12 px-6 bg-white dark:bg-slate-800 rounded-3xl border-2 border-slate-200 dark:border-slate-700 shadow-sm">
        <Headphones className="w-12 h-12 mx-auto text-indigo-500 mb-3" />
        <p className="text-slate-700 dark:text-slate-200 font-bold mb-2">
          Chưa có từ vựng nào để luyện nghe chính tả.
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          Hãy thêm vài từ vào Chủ đề hoặc học một phiên Daily trước để bắt đầu nhé!
        </p>
        <button
          type="button"
          onClick={onComplete}
          className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 cursor-pointer"
        >
          Quay lại
        </button>
      </div>
    );
  }

  if (state.result) {
    const accuracy =
      state.result.total > 0
        ? Math.round((state.result.correct / state.result.total) * 100)
        : 0;
    const missed = state.answers.filter((a) => !a.isCorrect);

    return (
      <div className="max-w-2xl mx-auto p-6 bg-white dark:bg-slate-800 rounded-3xl border-2 border-slate-200 dark:border-slate-700 shadow-lg space-y-6">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-3 bg-indigo-100 dark:bg-indigo-900/40 rounded-full flex items-center justify-center">
            <Award className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-1">
            Hoàn thành Nghe &amp; Chép chính tả!
          </h2>
          {topicTitle && (
            <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
              Chủ đề: {topicTitle}
            </p>
          )}
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Bạn viết đúng chính tả {state.result.correct}/{state.result.total} từ ({accuracy}%)
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl border border-emerald-200 dark:border-emerald-800">
            <div className="text-2xl font-black text-emerald-600">{state.result.correct}</div>
            <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Đúng chính tả</div>
          </div>
          <div className="p-3 bg-rose-50 dark:bg-rose-900/20 rounded-2xl border border-rose-200 dark:border-rose-800">
            <div className="text-2xl font-black text-rose-600">{state.result.incorrect}</div>
            <div className="text-xs font-bold text-rose-700 dark:text-rose-300">Sai chính tả</div>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl border border-indigo-200 dark:border-indigo-800">
            <div className="text-2xl font-black text-indigo-600">{accuracy}%</div>
            <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300">Độ chính xác</div>
          </div>
        </div>

        {missed.length > 0 && (
          <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 p-4 space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              Các từ cần luyện lại chính tả ({missed.length})
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {missed.map((item, idx) => (
                <div
                  key={`${item.word}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white dark:bg-slate-800 px-3.5 py-2.5 border border-rose-100 dark:border-slate-700"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-emerald-700 dark:text-emerald-400">
                        {item.word}
                      </span>
                      {item.phonetic && (
                        <span className="text-xs font-mono text-slate-500">
                          {item.phonetic}
                        </span>
                      )}
                      <span className="text-xs text-rose-500 line-through">
                        {item.userAnswer}
                      </span>
                    </div>
                    {item.meaning && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                        {item.meaning}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => speakText(item.word, { lang: accent, rate: 0.9 })}
                    className="p-2 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 shrink-0 cursor-pointer"
                    title="Nghe lại từ này"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={loadPractice}
            className="flex-1 py-3 bg-indigo-600 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Luyện lại
          </button>
          <button
            type="button"
            onClick={onComplete}
            className="flex-1 py-3 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl font-bold hover:bg-slate-200 dark:hover:bg-slate-600 cursor-pointer"
          >
            Hoàn tất
          </button>
        </div>
      </div>
    );
  }

  const maskedExample = current?.example
    ? maskTargetWordInExample(current.example, current.word)
    : "";
  const wordHint = buildWordHint(current?.word);
  const isLastQuestion = state.currentIndex + 1 >= state.vocabList.length;
  const spellingDiff =
    state.showFeedback && !state.isCorrect
      ? buildSpellingDiff(state.userInput, current?.word)
      : null;

  return (
    <div className="max-w-xl mx-auto p-6 bg-white dark:bg-slate-800 rounded-3xl border-2 border-slate-200 dark:border-slate-700 shadow-lg">
      {/* Header & progress */}
      <div className="flex flex-wrap justify-between items-center gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-xs font-extrabold uppercase tracking-wider">
            <Headphones className="w-3.5 h-3.5" />
            Nghe &amp; Chép chính tả
          </span>
          {topicTitle && (
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              · {topicTitle}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-700 p-0.5 text-[11px] font-extrabold">
            {[
              { code: "en-GB", label: "UK" },
              { code: "en-US", label: "US" },
            ].map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setAccent(item.code)}
                className={`px-2 py-1 rounded-lg transition cursor-pointer ${
                  accent === item.code
                    ? "bg-white dark:bg-slate-600 text-indigo-600 dark:text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-300"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <span className="text-xs font-extrabold text-slate-500 dark:text-slate-300">
            Câu {state.currentIndex + 1} / {state.vocabList.length}
          </span>
        </div>
      </div>

      <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full mb-5 overflow-hidden">
        <div
          className="bg-gradient-to-r from-[#f43f5e] to-[#6366f1] h-2 rounded-full transition-all duration-300"
          style={{
            width: `${((state.currentIndex + 1) / state.vocabList.length) * 100}%`,
          }}
        />
      </div>

      {/* Audio stage */}
      <div className="rounded-2xl border-2 border-indigo-100 dark:border-slate-700 bg-gradient-to-br from-[#eef2ff]/70 to-[#fff1f2]/60 dark:from-slate-900 dark:to-slate-900/60 p-5 text-center space-y-4 mb-5">
        <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
          Nghe phát âm rồi gõ lại đúng chính tả từ tiếng Anh{" "}
          <span className="text-slate-400">(phím tắt: Ctrl + Space để nghe lại)</span>
        </p>

        {!speechSupported && (
          <div className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            Trình duyệt hiện không hỗ trợ Web Speech API — hãy bật Gợi ý bên dưới để làm bài.
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => playAudio("normal")}
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-extrabold text-sm text-white shadow-[0_3px_0_#4338ca] transition active:translate-y-[1px] cursor-pointer ${
              speakingKind === "normal"
                ? "bg-[#4f46e5] ring-4 ring-indigo-300/60"
                : "bg-gradient-to-br from-[#6366f1] to-[#7c3aed] hover:brightness-105"
            }`}
          >
            <Volume2 className="w-4 h-4" />
            Nghe chuẩn
          </button>

          <button
            type="button"
            onClick={() => playAudio("slow")}
            className={`inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl font-extrabold text-xs border-2 transition cursor-pointer ${
              speakingKind === "slow"
                ? "border-amber-400 bg-amber-50 text-amber-800"
                : "border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-amber-300"
            }`}
          >
            <Turtle className="w-4 h-4 text-amber-600" />
            Nghe chậm (0.6x)
          </button>

          {current?.example && (
            <button
              type="button"
              onClick={() => playAudio("example")}
              className={`inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl font-extrabold text-xs border-2 transition cursor-pointer ${
                speakingKind === "example"
                  ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-300"
              }`}
            >
              <BookOpen className="w-4 h-4 text-emerald-600" />
              Nghe câu ví dụ
            </button>
          )}
        </div>

        {/* Context metadata (never leaks target word) */}
        <div className="space-y-2 pt-1">
          {current?.VocabType && (
            <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-slate-600">
              {current.VocabType}
            </span>
          )}
          {maskedExample && (
            <p className="text-sm text-slate-700 dark:text-slate-300 italic leading-relaxed">
              &ldquo;{maskedExample}&rdquo;
            </p>
          )}
        </div>

        {!state.showFeedback && (
          <div>
            <button
              type="button"
              onClick={() => dispatch({ type: "TOGGLE_HINT" })}
              className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              {state.showHint ? "Ẩn gợi ý" : "Hiện gợi ý (nghĩa & độ dài từ)"}
            </button>
            {state.showHint && (
              <div className="mt-2 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-3.5 py-2.5 space-y-1">
                {current?.meaning && (
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Nghĩa: {current.meaning}
                  </p>
                )}
                {wordHint && (
                  <p className="text-xs font-mono font-bold text-amber-800 dark:text-amber-300">
                    {wordHint}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Input form */}
      <form onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          type="text"
          value={state.userInput}
          onChange={(e) =>
            dispatch({ type: "SET_INPUT", payload: e.target.value })
          }
          disabled={state.showFeedback}
          placeholder="Gõ từ bạn nghe được..."
          autoComplete="off"
          spellCheck={false}
          className="w-full p-4 border-2 rounded-2xl text-center text-lg font-bold bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-300 dark:border-slate-600 focus:border-indigo-500 focus:outline-none disabled:bg-slate-100 dark:disabled:bg-slate-900/60"
        />

        {!state.showFeedback && (
          <button
            type="submit"
            disabled={!state.userInput.trim()}
            className="w-full mt-4 py-3.5 bg-gradient-to-r from-[#6366f1] to-[#7c3aed] text-white rounded-2xl font-extrabold text-sm shadow-[0_3px_0_#4338ca] hover:brightness-105 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            Kiểm tra chính tả
          </button>
        )}
      </form>

      {/* Feedback + Character-by-Character Spelling Diff */}
      {state.showFeedback && (
        <div
          className={`mt-5 p-4 rounded-2xl border-2 space-y-3 ${
            state.isCorrect
              ? "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800"
              : "bg-rose-50 border-rose-200 dark:bg-rose-950/30 dark:border-rose-800"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {state.isCorrect ? (
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
              )}
              <span
                className={`font-black text-sm ${
                  state.isCorrect
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-rose-700 dark:text-rose-300"
                }`}
              >
                {state.isCorrect
                  ? "Chính xác tuyệt đối!"
                  : "Chưa đúng chính tả — xem chỗ lệch bên dưới:"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => playAudio("normal")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-indigo-600 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Nghe lại
            </button>
          </div>

          {spellingDiff && (
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-slate-700 p-3 space-y-2 font-mono text-sm">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-sans font-extrabold uppercase text-slate-400 w-24">
                  Bạn gõ:
                </span>
                <div className="flex flex-wrap gap-0.5">
                  {spellingDiff.userChars.map((c, idx) => (
                    <span
                      key={idx}
                      className={`px-1 rounded ${
                        c.status === "extra"
                          ? "bg-rose-200 text-rose-900 font-black line-through"
                          : "text-slate-700 dark:text-slate-200"
                      }`}
                    >
                      {c.char === " " ? "\u00A0" : c.char}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-sans font-extrabold uppercase text-slate-400 w-24">
                  Chính tả đúng:
                </span>
                <div className="flex flex-wrap gap-0.5">
                  {spellingDiff.expectedChars.map((c, idx) => (
                    <span
                      key={idx}
                      className={`px-1 rounded ${
                        c.status === "missing"
                          ? "bg-emerald-200 text-emerald-950 font-black underline decoration-2"
                          : "text-emerald-700 dark:text-emerald-300 font-bold"
                      }`}
                    >
                      {c.char === " " ? "\u00A0" : c.char}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700 p-3 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-base font-black text-slate-900 dark:text-white">
                {current.word}
              </span>
              {current.phonetic && (
                <span className="text-xs font-mono text-slate-500">
                  {current.phonetic}
                </span>
              )}
            </div>
            {current.meaning && (
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {current.meaning}
              </p>
            )}
            {current.example && (
              <p className="text-xs italic text-slate-500 dark:text-slate-400 pt-0.5">
                &ldquo;{current.example}&rdquo;
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleNext}
            disabled={submitting}
            className="w-full py-3 bg-indigo-600 text-white rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
          >
            {submitting
              ? "Đang lưu kết quả..."
              : isLastQuestion
                ? "Xem kết quả"
                : "Từ tiếp theo"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
});

export default DictationPractice;
