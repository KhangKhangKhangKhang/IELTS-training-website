import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion"; // eslint-disable-line no-unused-vars
import { Spin, message } from "antd";
import { ArrowLeft, Check, RotateCcw } from "lucide-react";
import {
  startClozeAttemptAPI,
  submitClozeAttemptAPI,
} from "@/services/apiCloze";
import ClozePassageView from "./ClozePassageView";
import ClozeAttemptSummary from "./ClozeAttemptSummary";

const DIFFICULTY_STYLES = {
  1: "bg-[#dcfce7] text-[#166534]",
  2: "bg-[#fef3c7] text-[#92400e]",
  3: "bg-[#fee2e2] text-[#b91c1c]",
};
const DIFFICULTY_LABEL = { 1: "Dễ", 2: "Vừa", 3: "Khó" };

/**
 * Per-attempt cloze panel.
 *
 * Owns the attempt lifecycle:
 *   mount → startClozeAttemptAPI → set attempt
 *   user fills via chips / onClearBlank
 *   submit → submitClozeAttemptAPI → set result → renders <ClozeAttemptSummary>
 *
 * Props:
 *   - passage: ClozePassage row (from launcher).
 *   - bank: string[] word pool (typically the topic's vocab seeds).
 *   - onExit: return to launcher.
 *   - onPlayAgain: remount key bump (parent should pass a `key` prop and increment on replay).
 */
const ClozeAttemptPanel = ({ passage, bank = [], onExit }) => {
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await startClozeAttemptAPI(passage.idClozePassage);
        const payload = res?.data ?? res;
        if (cancelled || !payload) return;
        setAttempt({
          idClozeAttempt: payload.idClozeAttempt,
          blanks: payload.blanks,
          wordBank: payload.wordBank,
          wordBankItems: payload.wordBankItems,
        });
        setAnswers({});
        setResult(null);
      } catch (e) {
        if (!cancelled) {
          setError(e?.response?.data?.message ?? "Không thể bắt đầu bài cloze");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [passage.idClozePassage]);

  const usedWords = useMemo(() => {
    const s = new Set();
    for (const v of Object.values(answers)) {
      if (v && typeof v === "string") s.add(v);
    }
    return s;
  }, [answers]);

  const effectiveBank = useMemo(() => {
    if (attempt?.wordBank && attempt.wordBank.length > 0) return attempt.wordBank;
    if (passage?.wordBank && passage.wordBank.length > 0) return passage.wordBank;
    return bank ?? [];
  }, [attempt?.wordBank, passage?.wordBank, bank]);

  const effectiveBankItems = useMemo(() => {
    if (Array.isArray(attempt?.wordBankItems) && attempt.wordBankItems.length > 0) {
      return attempt.wordBankItems;
    }
    if (Array.isArray(passage?.wordBankItems) && passage.wordBankItems.length > 0) {
      return passage.wordBankItems;
    }
    return effectiveBank.map((w) => ({ word: w, imageUrl: null }));
  }, [attempt?.wordBankItems, passage?.wordBankItems, effectiveBank]);

  const handleChange = (id, value) => {
    if (result) return;
    setAnswers((prev) => ({ ...prev, [id]: value }));
  };

  const handleClearBlank = (id) => {
    if (result) return;
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const handlePickWord = (word) => {
    if (!attempt || result) return;
    const blanks = attempt.blanks ?? [];
    const sorted = [...blanks].sort((a, b) => a.position - b.position);
    // Find first blank with no current value AND no result placed.
    // Since chips are "used once", prevent placing same word twice.
    const target = sorted.find((b) => {
      const cur = answers[b.idClozeBlank];
      return !cur;
    });
    if (!target) {
      message.info("Đã điền hết các chỗ trống");
      return;
    }
    setAnswers((prev) => ({ ...prev, [target.idClozeBlank]: word }));
  };

  const submit = async () => {
    if (!attempt) return;
    setSubmitting(true);
    try {
      const formatted = (attempt.blanks ?? []).map((b) => ({
        idClozeBlank: b.idClozeBlank,
        userAnswer: answers[b.idClozeBlank] ?? "",
      }));
      const r = await submitClozeAttemptAPI(attempt.idClozeAttempt, formatted);
      const payload = r?.data ?? r;
      setResult(payload);
    } catch {
      message.error("Không thể nộp bài");
    } finally {
      setSubmitting(false);
    }
  };

  const playAgain = () => {
    setResult(null);
    setAnswers({});
    // Re-trigger start by changing passage id; simplest: bump local state
    // by calling startClozeAttemptAPI again.
    (async () => {
      try {
        const res = await startClozeAttemptAPI(passage.idClozePassage);
        const payload = res?.data ?? res;
        if (!payload) return;
        setAttempt({
          idClozeAttempt: payload.idClozeAttempt,
          blanks: payload.blanks,
          wordBank: payload.wordBank,
          wordBankItems: payload.wordBankItems,
        });
      } catch {
        message.error("Không thể tạo attempt mới");
      }
    })();
  };

  if (error) {
    return (
      <div className="rounded-3xl border-2 border-[#e6e6ed] bg-white p-6 shadow-[0_4px_0_#e6e6ed]">
        <p className="text-red-500 font-bold">{error}</p>
        <button
          type="button"
          onClick={onExit}
          className="mt-4 rounded-2xl bg-[#6366f1] px-4 py-2.5 text-sm font-extrabold text-white shadow-[0_3px_0_#4338ca] transition hover:bg-[#4f46e5]"
        >
          Quay lại
        </button>
      </div>
    );
  }

  if (!attempt) {
    return (
      <div className="flex justify-center py-10">
        <Spin />
      </div>
    );
  }

  const totalBlanks = attempt.blanks?.length ?? 0;
  const filled = Object.values(answers).filter((v) => v && v.trim()).length;
  const pct = totalBlanks > 0 ? Math.round((filled / totalBlanks) * 100) : 0;
  const canSubmit = filled > 0 && !result;

  return (
    <motion.div
      key={attempt.idClozeAttempt}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="space-y-4"
    >
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 rounded-xl px-2 py-2 text-sm font-bold text-[#6366f1] transition-colors hover:bg-[#eef2ff]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Quay lại
          </button>
          <span className="rounded-full bg-[#eef2ff] px-3 py-1 text-xs font-bold text-[#4f46e5]">
            Đang làm
          </span>
        </div>
        <h1 className="font-heading text-xl font-black tracking-tight text-[#1e1b4b]">
          {passage.title}
        </h1>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-bold ${
              DIFFICULTY_STYLES[passage.difficulty ?? 1] ?? DIFFICULTY_STYLES[1]
            }`}
          >
            {DIFFICULTY_LABEL[passage.difficulty ?? 1] ?? "Dễ"}
          </span>
          <span className="text-xs text-[#64748b]">
            {totalBlanks} chỗ trống · {filled}/{totalBlanks} đã điền
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[#e2e8f0]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#6366f1] to-[#a855f7] transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </header>

      {passage.imageUrl && (
        <figure className="overflow-hidden rounded-3xl border-2 border-[#e6e6ed] bg-white p-3 shadow-[0_2px_0_#e6e6ed]">
          <div className="relative overflow-hidden rounded-2xl">
            <img
              src={passage.imageUrl}
              alt={`Ảnh ngữ cảnh: ${passage.title}`}
              className="h-56 max-h-72 w-full object-cover"
            />
            <span className="absolute bottom-3 left-3 rounded-full bg-slate-900/75 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
              📷 Ngữ cảnh bài đọc
            </span>
          </div>
          <figcaption className="mt-2 text-center text-xs text-[#94a3b8]">
            Ngữ cảnh: {passage.title}
          </figcaption>
        </figure>
      )}

      <article className="rounded-3xl border-2 border-[#e6e6ed] bg-white p-5 shadow-[0_4px_0_#e6e6ed] sm:p-6">
        <ClozePassageView
          passageText={passage.passageText}
          blanks={attempt.blanks}
          answers={answers}
          results={result?.results}
          disabled={!!result}
          bank={effectiveBank}
          bankItems={effectiveBankItems}
          usedWords={usedWords}
          onChange={handleChange}
          onClearBlank={handleClearBlank}
          onPickWord={handlePickWord}
        />
      </article>

      {!result && (
        <button
          type="button"
          onClick={submit}
          disabled={!canSubmit || submitting}
          className="w-full rounded-2xl bg-[#6366f1] px-4 py-3.5 text-sm font-extrabold text-white shadow-[0_4px_0_#4338ca] transition-all hover:bg-[#5558dc] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className="inline-flex items-center justify-center gap-2">
            {submitting ? (
              <RotateCcw className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="h-4 w-4" aria-hidden="true" />
            )}
            {submitting ? "Đang nộp..." : "Nộp bài"}
          </span>
        </button>
      )}

      {result && (
        <ClozeAttemptSummary
          result={result}
          passageTitle={passage.title}
          onPlayAgain={playAgain}
          onBackToList={onExit}
        />
      )}
    </motion.div>
  );
};

export default ClozeAttemptPanel;