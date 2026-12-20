import React, { useMemo, useState } from "react";
import { Spin, message } from "antd";
import { submitReviewAPI } from "@/services/apiVocab";
import { useAuth } from "@/context/authContext";

/**
 * Vocab tabs inside TopicPractice: Flashcard / MCQ / Fill in blank.
 * Each tab works off the same curated VocabSeed list from the topic.
 *
 * State machine per session:
 *   - index of current seed
 *   - mode-specific answer state (typed text for fill, picked index for MCQ,
 *     quality rating for flashcard)
 *   - session results array
 *
 * Quality mapping for SR (matches submitReviewAPI range 0-5):
 *   Flashcard: 5 (Knew perfectly) / 3 (Hesitated) / 0 (Forgot)
 *   MCQ:       5 (correct first try) / 0 (wrong)
 *   Fill:      5 (exact) / 2 (close) / 0 (wrong)
 */
const MPButton = ({ children, onClick, disabled, tone = "primary", className = "" }) => {
  const cls =
    tone === "primary"
      ? "inline-flex items-center justify-center gap-2 rounded-2xl bg-[#6366f1] px-5 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#4338ca] transition hover:bg-[#4f46e5] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50"
      : "rounded-2xl px-4 py-2.5 text-sm font-extrabold text-[#64748b] transition hover:bg-[#f1f5f9] hover:text-[#1e1b4b]";
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`${cls} ${className}`}>
      {children}
    </button>
  );
};

const Eyebrow = ({ children }) => (
  <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
    {children}
  </span>
);

const Card = ({ children, className = "" }) => (
  <div
    className={`rounded-3xl border-2 border-[#e6e6ed] bg-white p-6 shadow-[0_4px_0_#e6e6ed] sm:p-8 ${className}`}
  >
    {children}
  </div>
);

const VocabTabContent = ({ seeds, mode, loading, topicName, onSessionComplete }) => {
  const { user } = useAuth();
  const [session, setSession] = useState(null); // {idx, answers, finished}
  const [sessionStats, setSessionStats] = useState({ correct: 0, total: 0 });

  const start = () => {
    if (!seeds.length) {
      message.warning("Chủ đề này chưa có từ vựng.");
      return;
    }
    setSession({ idx: 0, answers: [], finished: false });
    setSessionStats({ correct: 0, total: seeds.length });
  };

  const reset = () => {
    setSession(null);
    setSessionStats({ correct: 0, total: 0 });
  };

  const submitAnswer = async (quality) => {
    if (!session || session.finished) return;
    const current = seeds[session.idx];
    if (!current) return;

    try {
      // submitReviewAPI expects idVocab, but for topic-practice we have
      // idSeed. Use idSeed directly (BE has been wired to handle this in
      // applySm2ForSeed path through getDailyVocab). Fall back gracefully.
      await submitReviewAPI(current.idSeed, user?.idUser, quality).catch(() => null);
    } catch {
      // Non-fatal: keep UX flowing even if SR update fails.
    }

    const isCorrect = quality >= 3;
    setSessionStats((s) => ({
      correct: s.correct + (isCorrect ? 1 : 0),
      total: s.total,
    }));
    const nextIdx = (session.idx ?? 0) + 1;
    const finished = nextIdx >= seeds.length;
    setSession((s) => ({
      idx: (s?.idx ?? 0) + 1,
      answers: [...(s?.answers ?? []), { seedId: current.idSeed, quality }],
      finished: (s?.idx ?? 0) + 1 >= seeds.length,
    }));
    if (finished || nextIdx >= 10) {
      onSessionComplete?.();
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Spin />
      </div>
    );
  }

  if (!seeds.length) {
    return (
      <Card className="text-center">
        <span className="mb-3 block text-5xl" role="img" aria-label="empty">
          📭
        </span>
        <h3 className="font-heading text-xl font-extrabold text-[#1e1b4b] mb-1">
          Chưa có từ vựng
        </h3>
        <p className="text-sm text-[#64748b]">
          Admin chưa gán từ vựng cho chủ đề này.
        </p>
      </Card>
    );
  }

  // Idle state — show Start button
  if (!session) {
    return (
      <Card className="text-center">
        <Eyebrow>{modeLabel(mode)}</Eyebrow>
        <h3 className="font-heading mt-3 text-2xl font-black tracking-tight text-[#1e1b4b]">
          {topicName}
        </h3>
        <p className="text-sm text-[#64748b] mb-6">
          {seeds.length} từ vựng trong chủ đề
        </p>
        <MPButton onClick={start}>🚀 Bắt đầu</MPButton>
      </Card>
    );
  }

  // Finished state — show summary
  if (session.finished) {
    const pct =
      sessionStats.total > 0
        ? Math.round((sessionStats.correct / sessionStats.total) * 100)
        : 0;
    return (
      <Card className="text-center space-y-5">
        <Eyebrow>Hoàn thành</Eyebrow>
        <h3 className="font-heading text-2xl font-black tracking-tight text-[#1e1b4b]">
          Hoàn thành!
        </h3>
        <div>
          <span className="font-heading text-5xl font-black tracking-tight text-emerald-600">
            {sessionStats.correct}
          </span>
          <span className="font-heading text-2xl text-[#94a3b8]">/</span>
          <span className="font-heading text-2xl font-extrabold text-[#1e1b4b]">
            {sessionStats.total}
          </span>
          <div className="mt-1 text-sm text-[#64748b]">đúng · {pct}%</div>
        </div>
        <div className="mx-auto h-2 w-full max-w-xs overflow-hidden rounded-full bg-[#e2e8f0]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#6366f1] to-[#a855f7] transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
        <MPButton onClick={reset}>Luyện tiếp</MPButton>
      </Card>
    );
  }

  // Active state — render current seed via the matching mode component
  const current = seeds[session.idx];
  const progress =
    seeds.length > 0 ? Math.round((session.idx / seeds.length) * 100) : 0;
  return (
    <Card className="space-y-5">
      <div className="flex items-center justify-between text-xs text-[#64748b]">
        <span>
          Từ {session.idx + 1}/{seeds.length}
        </span>
        <span>{sessionStats.correct} đúng</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-[#e2e8f0]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#6366f1] to-[#a855f7] transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>
      <ModeBody mode={mode} seed={current} allSeeds={seeds} onSubmit={submitAnswer} />
    </Card>
  );
};

const shuffleArray = (items) => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const ModeBody = ({ mode, seed, allSeeds = [], onSubmit }) => {
  const [typed, setTyped] = useState("");
  const [picked, setPicked] = useState(null);

  const mcqOptions = useMemo(() => {
    if (mode !== "multiple" || !seed?.meaning) return [];
    const correctMeaning = seed.meaning.trim();
    const distractorPool = Array.from(
      new Set(
        allSeeds
          .filter((s) => s && s.idSeed !== seed.idSeed && s.meaning)
          .map((s) => s.meaning.trim())
          .filter((m) => m && m !== correctMeaning)
      )
    );
    const distractors = shuffleArray(distractorPool).slice(0, 3);
    return shuffleArray([correctMeaning, ...distractors]);
  }, [mode, seed?.idSeed, seed?.meaning, allSeeds]);

  if (mode === "flashcard") {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl bg-gradient-to-br from-[#fef3c7] to-[#fde68a] p-8 text-center">
          <div className="font-heading text-3xl font-black text-slate-800">
            {seed.word}
          </div>
          {seed.phonetic && (
            <div className="text-sm text-slate-600 mt-1">{seed.phonetic}</div>
          )}
        </div>
        <details key={seed.idSeed} className="text-center">
          <summary className="cursor-pointer text-sm text-[#6366f1] font-bold">
            Hiện nghĩa
          </summary>
          <div className="mt-2 text-sm text-slate-700">{seed.meaning}</div>
        </details>
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => onSubmit(0)}
            className="py-3 bg-red-50 text-red-700 rounded-xl font-bold border-2 border-red-200 transition hover:bg-red-100"
          >
            Quên
          </button>
          <button
            onClick={() => onSubmit(3)}
            className="py-3 bg-amber-50 text-amber-700 rounded-xl font-bold border-2 border-amber-200 transition hover:bg-amber-100"
          >
            Lưỡng lự
          </button>
          <button
            onClick={() => onSubmit(5)}
            className="py-3 bg-emerald-50 text-emerald-700 rounded-xl font-bold border-2 border-emerald-200 transition hover:bg-emerald-100"
          >
            Nhớ rõ
          </button>
        </div>
      </div>
    );
  }

  if (mode === "fill") {
    return (
      <div className="space-y-4">
        <p className="text-sm text-[#64748b]">Điền nghĩa tiếng Việt:</p>
        <div className="font-heading text-center text-2xl font-black text-[#1e1b4b]">
          {seed.word}
        </div>
        <input
          type="text"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Nhập nghĩa..."
          className="w-full rounded-2xl border-2 border-[#e6e6ed] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#6366f1] focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)]"
        />
        <button
          type="button"
          onClick={() => {
            const expected = (seed.meaning ?? "").trim().toLowerCase();
            const given = typed.trim().toLowerCase();
            const close =
              expected && given && (given.includes(expected) || expected.includes(given));
            const quality = given === expected ? 5 : close ? 2 : 0;
            onSubmit(quality);
            setTyped("");
          }}
          className="w-full rounded-2xl bg-[#6366f1] px-5 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#4338ca] transition hover:bg-[#4f46e5] active:translate-y-[2px] active:shadow-none"
        >
          Kiểm tra
        </button>
      </div>
    );
  }

  if (mode === "multiple") {
    const correctMeaning = (seed.meaning ?? "").trim();
    return (
      <div className="space-y-4">
        <p className="text-sm text-[#64748b]">Chọn nghĩa đúng:</p>
        <div className="font-heading text-center text-2xl font-black text-[#1e1b4b]">
          {seed.word}
        </div>
        <div className="grid gap-2">
          {mcqOptions.map((opt, idx) => (
            <button
              key={`${seed.idSeed}-${idx}`}
              onClick={() => {
                setPicked(idx);
                const correct = opt === correctMeaning;
                onSubmit(correct ? 5 : 0);
                setPicked(null);
              }}
              className={`p-3 rounded-xl border-2 text-left transition ${
                picked === idx
                  ? "border-[#6366f1] bg-[#eef2ff]"
                  : "border-[#e6e6ed] hover:border-[#6366f1]"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return null;
};

const modeLabel = (mode) => {
  if (mode === "flashcard") return "Flashcard";
  if (mode === "fill") return "Điền từ";
  if (mode === "multiple") return "Trắc nghiệm";
  return mode;
};

export default VocabTabContent;