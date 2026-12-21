import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
  memo,
} from "react";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle,
  Headphones,
  Lightbulb,
  ListChecks,
  PenLine,
  RotateCcw,
  Sparkles,
  Turtle,
  Volume2,
  XCircle,
  Zap,
} from "lucide-react";
import { useAuth } from "../../context/authContext";
import { submitPracticeAPI } from "../../services/apiVocab";
import VocabImage from "./VocabImage";
import {
  buildFirstLetterBlank,
  buildSmartReviewQueue,
  buildSpellingDiff,
  buildWordHint,
  isVocabAnswerMatch,
  maskTargetWordInExample,
} from "../../lib/vocabPractice";

const MODE_META = {
  mcq_en_vi: {
    label: "Chọn nghĩa nhanh",
    icon: <Zap className="w-3.5 h-3.5" />,
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    guide: "Nhìn từ tiếng Anh (có thể nghe phát âm) và chọn đúng nghĩa tiếng Việt.",
  },
  mcq_vi_en: {
    label: "Chọn từ đúng",
    icon: <ListChecks className="w-3.5 h-3.5" />,
    badge: "bg-purple-50 text-purple-700 border-purple-200",
    guide: "Đọc nghĩa và ngữ cảnh bên dưới rồi chọn từ tiếng Anh chính xác.",
  },
  fill: {
    label: "Điền từ ngữ cảnh",
    icon: <PenLine className="w-3.5 h-3.5" />,
    badge: "bg-cyan-50 text-cyan-700 border-cyan-200",
    guide: "Gõ đúng từ tiếng Anh tương ứng với nghĩa và câu ví dụ bên dưới.",
  },
  dictation: {
    label: "Nghe & Chép chính tả",
    icon: <Headphones className="w-3.5 h-3.5" />,
    badge: "bg-rose-50 text-rose-700 border-rose-200",
    guide: "Nghe phát âm rồi gõ chính xác từng chữ cái (Ctrl + Space để nghe lại).",
  },
};

function speakWord(text, { lang = "en-GB", rate = 0.95, onStart, onEnd } = {}) {
  if (typeof window === "undefined" || !window.speechSynthesis || !text) {
    onEnd?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    const voices = window.speechSynthesis.getVoices?.() || [];
    const exact = voices.find((v) => v.lang?.toLowerCase() === lang.toLowerCase());
    const fallback = voices.find((v) => v.lang?.toLowerCase().startsWith("en"));
    if (exact || fallback) utterance.voice = exact || fallback;
    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utterance);
  } catch {
    onEnd?.();
  }
}

const SmartVocabReview = memo(function SmartVocabReview({
  words = [],
  distractorPool = [],
  title = "Ôn tập thông minh",
  modeFilter = "mixed",
  maxItems = 20,
  onComplete,
}) {
  const { user } = useAuth();
  const [queue, setQueue] = useState([]);
  const [index, setIndex] = useState(0);
  const [userInput, setUserInput] = useState("");
  const [selectedOption, setSelectedOption] = useState(null);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState(null); // { isCorrect, typed }
  const [firstAttempts, setFirstAttempts] = useState([]); // unique per initial card for SM-2
  const [streak, setStreak] = useState(0);
  const [accent, setAccent] = useState("en-GB");
  const [speakingKind, setSpeakingKind] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState(null);
  const inputRef = useRef(null);

  const initSession = useCallback(() => {
    const nextQueue = buildSmartReviewQueue(words, distractorPool, {
      maxItems,
      modeFilter,
    });
    setQueue(nextQueue);
    setIndex(0);
    setUserInput("");
    setSelectedOption(null);
    setShowHint(false);
    setFeedback(null);
    setFirstAttempts([]);
    setStreak(0);
    setSummary(null);
  }, [words, distractorPool, maxItems, modeFilter]);

  useEffect(() => {
    initSession();
    return () => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, [initSession]);

  const currentItem = queue[index] || null;
  const vocab = currentItem?.vocab || null;
  const mode = currentItem?.mode || "fill";
  const isTypingMode = mode === "fill" || mode === "dictation";

  const playAudio = useCallback(
    (kind = "normal") => {
      if (!vocab?.word) return;
      const text = kind === "example" && vocab.example ? vocab.example : vocab.word;
      const rate = kind === "slow" ? 0.62 : 0.95;
      speakWord(text, {
        lang: accent,
        rate,
        onStart: () => setSpeakingKind(kind),
        onEnd: () => setSpeakingKind(null),
      });
    },
    [vocab?.word, vocab?.example, accent]
  );

  // Auto-play audio on dictation cards & focus input on typing cards
  useEffect(() => {
    if (!currentItem || feedback || summary) return undefined;
    const timer = setTimeout(() => {
      if (currentItem.mode === "dictation") {
        playAudio("normal");
      }
      if (currentItem.mode === "fill" || currentItem.mode === "dictation") {
        inputRef.current?.focus();
      }
    }, 260);
    return () => clearTimeout(timer);
  }, [currentItem, feedback, summary, playAudio]);

  // Ctrl+Space replays pronunciation
  useEffect(() => {
    if (!currentItem || summary) return undefined;
    const onKeyDown = (e) => {
      if (e.ctrlKey && e.code === "Space") {
        e.preventDefault();
        playAudio("normal");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentItem, summary, playAudio]);

  const recordOutcome = (isCorrect, typedValue) => {
    setFeedback({ isCorrect, typed: typedValue });
    setStreak((s) => (isCorrect ? s + 1 : 0));

    if (!currentItem.isRetry) {
      setFirstAttempts((prev) => [
        ...prev,
        {
          idVocab: vocab.idVocab,
          word: vocab.word,
          meaning: vocab.meaning,
          phonetic: vocab.phonetic,
          userAnswer: typedValue,
          isCorrect,
        },
      ]);

      // Automatically re-queue a missed word once at the end as active recall
      if (!isCorrect) {
        const retryMode =
          currentItem.mode === "dictation"
            ? "dictation"
            : String(vocab.meaning || "").trim()
              ? "fill"
              : "dictation";
        setQueue((prev) => [
          ...prev,
          {
            id: `${currentItem.id}-retry`,
            vocab,
            mode: retryMode,
            options: [],
            isRetry: true,
          },
        ]);
      }
    }
  };

  const handleSelectOption = (option) => {
    if (feedback || !currentItem) return;
    setSelectedOption(option);
    const expected =
      mode === "mcq_en_vi" ? vocab.meaning : vocab.word;
    const isCorrect = isVocabAnswerMatch(option, expected);
    recordOutcome(isCorrect, option);
  };

  const handleTypingSubmit = (e) => {
    e.preventDefault();
    if (feedback || !currentItem) return;
    const trimmed = userInput.trim();
    if (!trimmed) return;
    const isCorrect = isVocabAnswerMatch(trimmed, vocab.word);
    recordOutcome(isCorrect, trimmed);
  };

  const finishSession = async () => {
    setSubmitting(true);
    try {
      const submittable = firstAttempts.filter((a) => Boolean(a.idVocab));
      if (user?.idUser && submittable.length > 0) {
        const res = await submitPracticeAPI(
          user.idUser,
          "smart_review",
          submittable
        );
        setSummary(
          res.data?.summary ||
            res.summary || {
              correct: firstAttempts.filter((a) => a.isCorrect).length,
              incorrect: firstAttempts.filter((a) => !a.isCorrect).length,
              total: firstAttempts.length,
            }
        );
      } else {
        const correct = firstAttempts.filter((a) => a.isCorrect).length;
        setSummary({
          correct,
          incorrect: firstAttempts.length - correct,
          total: firstAttempts.length,
        });
      }
    } catch (err) {
      console.error("Failed to submit smart review:", err);
      const correct = firstAttempts.filter((a) => a.isCorrect).length;
      setSummary({
        correct,
        incorrect: firstAttempts.length - correct,
        total: firstAttempts.length,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (index + 1 < queue.length) {
      setIndex((i) => i + 1);
      setUserInput("");
      setSelectedOption(null);
      setShowHint(false);
      setFeedback(null);
    } else {
      finishSession();
    }
  };

  if (queue.length === 0) {
    return (
      <div className="max-w-xl mx-auto text-center py-12 px-6 bg-white dark:bg-slate-800 rounded-3xl border-2 border-slate-200 dark:border-slate-700 shadow-sm">
        <Sparkles className="w-12 h-12 mx-auto text-indigo-500 mb-3" />
        <p className="text-slate-700 dark:text-slate-200 font-bold mb-2">
          Chưa có từ vựng nào để ôn tập.
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          Hãy thêm từ vào chủ đề này trước rồi bấm Ôn tập nhé!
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

  if (summary) {
    const accuracy =
      summary.total > 0 ? Math.round((summary.correct / summary.total) * 100) : 0;
    const missed = firstAttempts.filter((a) => !a.isCorrect);

    return (
      <div className="max-w-2xl mx-auto p-6 bg-white dark:bg-slate-800 rounded-3xl border-2 border-slate-200 dark:border-slate-700 shadow-lg space-y-6">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-3 bg-indigo-100 dark:bg-indigo-900/40 rounded-full flex items-center justify-center">
            <Award className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">
            Hoàn thành phiên ôn tập!
          </h2>
          <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 mt-1">
            {title}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Đúng ngay lần đầu {summary.correct}/{summary.total} từ ({accuracy}%) · Tiến độ SM-2 đã được cập nhật
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl border border-emerald-200 dark:border-emerald-800">
            <div className="text-2xl font-black text-emerald-600">{summary.correct}</div>
            <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Nhớ vững</div>
          </div>
          <div className="p-3 bg-rose-50 dark:bg-rose-900/20 rounded-2xl border border-rose-200 dark:border-rose-800">
            <div className="text-2xl font-black text-rose-600">{summary.incorrect}</div>
            <div className="text-xs font-bold text-rose-700 dark:text-rose-300">Cần ôn thêm</div>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-900/20 rounded-2xl border border-indigo-200 dark:border-indigo-800">
            <div className="text-2xl font-black text-indigo-600">{accuracy}%</div>
            <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300">Chính xác</div>
          </div>
        </div>

        {missed.length > 0 && (
          <div className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Từ đã ôn bổ sung trong phiên ({missed.length})
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {missed.map((item, idx) => (
                <div
                  key={`${item.word}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-xl bg-white dark:bg-slate-800 px-3.5 py-2.5 border border-amber-100 dark:border-slate-700"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-slate-900 dark:text-white">
                        {item.word}
                      </span>
                      {item.phonetic && (
                        <span className="text-xs font-mono text-slate-500">
                          {item.phonetic}
                        </span>
                      )}
                    </div>
                    {item.meaning && (
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {item.meaning}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => speakWord(item.word, { lang: accent, rate: 0.92 })}
                    className="p-2 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 shrink-0 cursor-pointer"
                    title="Nghe phát âm"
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
            onClick={initSession}
            className="flex-1 py-3 bg-indigo-600 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Ôn vòng mới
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

  const meta = MODE_META[mode] || MODE_META.fill;
  const firstLetterBlank = vocab?.word ? buildFirstLetterBlank(vocab.word) : "";
  const maskedExample = vocab?.example
    ? maskTargetWordInExample(vocab.example, vocab.word, {
        replacement: mode === "fill" ? firstLetterBlank : "______",
      })
    : "";
  const wordHint = buildWordHint(vocab?.word);
  const isLast = index + 1 >= queue.length;
  const spellingDiff =
    feedback && !feedback.isCorrect && isTypingMode
      ? buildSpellingDiff(feedback.typed, vocab.word)
      : null;

  return (
    <div className="max-w-xl mx-auto p-6 bg-white dark:bg-slate-800 rounded-3xl border-2 border-slate-200 dark:border-slate-700 shadow-lg">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-extrabold ${meta.badge}`}
          >
            <span>{meta.icon}</span>
            {meta.label}
          </span>
          {currentItem.isRetry && (
            <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-800 text-[11px] font-extrabold">
              🔁 Ôn lại câu vừa sai
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {streak >= 2 && (
            <span className="px-2 py-0.5 rounded-lg bg-orange-50 text-orange-600 text-xs font-extrabold">
              🔥 {streak}
            </span>
          )}
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-700 p-0.5 text-[11px] font-extrabold">
            {["en-GB", "en-US"].map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setAccent(code)}
                className={`px-2 py-0.5 rounded-lg transition cursor-pointer ${
                  accent === code
                    ? "bg-white dark:bg-slate-600 text-indigo-600 dark:text-white shadow-xs"
                    : "text-slate-500 dark:text-slate-300"
                }`}
              >
                {code === "en-GB" ? "UK" : "US"}
              </button>
            ))}
          </div>
          <span className="text-xs font-extrabold text-slate-500 dark:text-slate-300">
            {index + 1}/{queue.length}
          </span>
        </div>
      </div>

      <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full mb-5 overflow-hidden">
        <div
          className="bg-gradient-to-r from-[#6366f1] via-[#a855f7] to-[#fb7185] h-2 rounded-full transition-all duration-300"
          style={{ width: `${((index + 1) / queue.length) * 100}%` }}
        />
      </div>

      {/* Prompt area per mode */}
      <div className="rounded-2xl border-2 border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-5 text-center space-y-3 mb-5">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {meta.guide}
        </p>

        {vocab?.imageUrl && (
          <div className="flex justify-center">
            <VocabImage
              src={vocab.imageUrl}
              word={vocab.word}
              size="lg"
              className="max-w-xs !h-40 shadow-sm"
              showPlaceholder={false}
            />
          </div>
        )}

        {mode === "mcq_en_vi" && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-center gap-2.5 flex-wrap">
              <h3 className="text-3xl font-black text-slate-900 dark:text-white">
                {vocab.word}
              </h3>
              <button
                type="button"
                onClick={() => playAudio("normal")}
                className="p-2 rounded-xl bg-indigo-100 text-indigo-700 hover:bg-indigo-200 cursor-pointer"
                title="Nghe phát âm"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-center gap-2 flex-wrap">
              {vocab.phonetic && (
                <span className="text-sm font-mono text-slate-500">
                  {vocab.phonetic}
                </span>
              )}
              {vocab.VocabType && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-slate-600">
                  {vocab.VocabType}
                </span>
              )}
            </div>
            {vocab.example && (
              <p className="text-xs italic text-slate-500 dark:text-slate-400 pt-1">
                &ldquo;{vocab.example}&rdquo;
              </p>
            )}
          </div>
        )}

        {(mode === "mcq_vi_en" || mode === "fill") && (
          <div className="space-y-2 pt-1">
            {vocab.VocabType && (
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-slate-600">
                {vocab.VocabType}
              </span>
            )}
            <p className="text-xl font-black text-slate-900 dark:text-white leading-snug">
              {vocab.meaning}
            </p>
            {maskedExample ? (
              <p className="text-sm italic text-slate-600 dark:text-slate-300">
                &ldquo;{maskedExample}&rdquo;
              </p>
            ) : (
              mode === "fill" &&
              !feedback &&
              firstLetterBlank && (
                <div className="inline-flex items-center gap-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 px-3 py-1 text-xs font-mono font-bold text-indigo-700 dark:text-indigo-300">
                  <span>Khung từ:</span>
                  <span>{firstLetterBlank}</span>
                </div>
              )
            )}
            {mode === "fill" && !feedback && wordHint && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  {showHint ? "Ẩn gợi ý thêm" : "Gợi ý thêm (mở chữ cái cuối)"}
                </button>
                {showHint && (
                  <p className="mt-1.5 text-xs font-mono font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-1.5 inline-block">
                    {wordHint}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {mode === "dictation" && (
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => playAudio("normal")}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl font-extrabold text-sm text-white shadow-[0_3px_0_#4338ca] cursor-pointer ${
                  speakingKind === "normal"
                    ? "bg-[#4f46e5] ring-4 ring-indigo-300/60"
                    : "bg-gradient-to-br from-[#6366f1] to-[#7c3aed]"
                }`}
              >
                <Headphones className="w-4 h-4" />
                Nghe chuẩn
              </button>
              <button
                type="button"
                onClick={() => playAudio("slow")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl font-extrabold text-xs border-2 border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-amber-300 cursor-pointer"
              >
                <Turtle className="w-4 h-4 text-amber-600" />
                Nghe chậm
              </button>
              {vocab.example && (
                <button
                  type="button"
                  onClick={() => playAudio("example")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl font-extrabold text-xs border-2 border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-300 cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-emerald-600" />
                  Nghe câu ví dụ
                </button>
              )}
            </div>
            {vocab.VocabType && (
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase bg-white dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-slate-600">
                {vocab.VocabType}
              </span>
            )}
            {maskedExample && (
              <p className="text-sm italic text-slate-600 dark:text-slate-300">
                &ldquo;{maskedExample}&rdquo;
              </p>
            )}
            {!feedback && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  {showHint ? "Ẩn gợi ý" : "Hiện gợi ý (nghĩa & độ dài)"}
                </button>
                {showHint && (
                  <div className="mt-1.5 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 px-3 py-2 space-y-1">
                    {vocab.meaning && (
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        Nghĩa: {vocab.meaning}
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
        )}
      </div>

      {/* Interaction: MCQ or Typing */}
      {!isTypingMode ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {currentItem.options.map((opt, idx) => {
            const expected = mode === "mcq_en_vi" ? vocab.meaning : vocab.word;
            const isCorrectOpt = isVocabAnswerMatch(opt, expected);
            const isSelected = selectedOption === opt;
            let cls =
              "border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-indigo-400 hover:bg-indigo-50/40";
            if (feedback) {
              if (isCorrectOpt) {
                cls =
                  "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 font-bold";
              } else if (isSelected) {
                cls =
                  "border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200";
              } else {
                cls =
                  "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 text-slate-400";
              }
            }
            return (
              <button
                key={`${opt}-${idx}`}
                type="button"
                disabled={Boolean(feedback)}
                onClick={() => handleSelectOption(opt)}
                className={`p-3.5 rounded-2xl border-2 text-left text-sm font-semibold transition flex items-start gap-2.5 cursor-pointer disabled:cursor-default ${cls}`}
              >
                <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-black flex items-center justify-center shrink-0">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className="leading-snug">{opt}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <form onSubmit={handleTypingSubmit}>
          <input
            ref={inputRef}
            type="text"
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            disabled={Boolean(feedback)}
            placeholder={
              mode === "dictation"
                ? "Gõ từ bạn nghe được..."
                : "Nhập từ tiếng Anh..."
            }
            autoComplete="off"
            spellCheck={false}
            className="w-full p-4 border-2 rounded-2xl text-center text-lg font-bold bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-300 dark:border-slate-600 focus:border-indigo-500 focus:outline-none disabled:bg-slate-100 dark:disabled:bg-slate-900/60"
          />
          {!feedback && (
            <button
              type="submit"
              disabled={!userInput.trim()}
              className="w-full mt-3.5 py-3.5 bg-gradient-to-r from-[#6366f1] to-[#7c3aed] text-white rounded-2xl font-extrabold text-sm shadow-[0_3px_0_#4338ca] hover:brightness-105 disabled:opacity-40 cursor-pointer"
            >
              Kiểm tra đáp án
            </button>
          )}
        </form>
      )}

      {/* Feedback drawer */}
      {feedback && (
        <div
          className={`mt-5 p-4 rounded-2xl border-2 space-y-3 ${
            feedback.isCorrect
              ? "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-800"
              : "bg-rose-50 border-rose-200 dark:bg-rose-950/30 dark:border-rose-800"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {feedback.isCorrect ? (
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
              )}
              <span
                className={`font-black text-sm ${
                  feedback.isCorrect
                    ? "text-emerald-700 dark:text-emerald-300"
                    : "text-rose-700 dark:text-rose-300"
                }`}
              >
                {feedback.isCorrect
                  ? "Chính xác!"
                  : currentItem.isRetry
                    ? "Vẫn chưa đúng — xem kỹ đáp án bên dưới nhé:"
                    : "Chưa đúng — hệ thống sẽ hỏi lại từ này ở cuối phiên!"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => playAudio("normal")}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-indigo-600 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Nghe
            </button>
          </div>

          {spellingDiff && (
            <div className="rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-slate-700 p-3 space-y-1.5 font-mono text-sm">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-sans font-extrabold uppercase text-slate-400 w-24">
                  Bạn gõ:
                </span>
                <div className="flex flex-wrap gap-0.5">
                  {spellingDiff.userChars.map((c, i) => (
                    <span
                      key={i}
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
                  Đáp án đúng:
                </span>
                <div className="flex flex-wrap gap-0.5">
                  {spellingDiff.expectedChars.map((c, i) => (
                    <span
                      key={i}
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
                {vocab.word}
              </span>
              {vocab.phonetic && (
                <span className="text-xs font-mono text-slate-500">
                  {vocab.phonetic}
                </span>
              )}
            </div>
            {vocab.meaning && (
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {vocab.meaning}
              </p>
            )}
            {vocab.example && (
              <p className="text-xs italic text-slate-500 dark:text-slate-400">
                &ldquo;{vocab.example}&rdquo;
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
              : isLast
                ? "Xem kết quả"
                : "Tiếp theo"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
});

export default SmartVocabReview;
