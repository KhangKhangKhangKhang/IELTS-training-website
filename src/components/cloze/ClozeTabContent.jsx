import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Spin, message } from "antd";
import { ArrowLeft, Check, RotateCcw } from "lucide-react";
import {
  getClozePassageDetailAPI,
  startClozeAttemptAPI,
  submitClozeAttemptAPI,
} from "@/services/apiCloze";
import { CheckCircleTwoTone, CloseCircleTwoTone } from "@ant-design/icons";
import SegmentedToggle from "./SegmentedToggle";
import ClozeAttemptSummary from "./ClozeAttemptSummary";

const DIFFICULTY_STYLES = {
  1: "bg-[#dcfce7] text-[#166534]",
  2: "bg-[#fef3c7] text-[#92400e]",
  3: "bg-[#fee2e2] text-[#b91c1c]",
};
const DIFFICULTY_LABEL = { 1: "Dễ", 2: "Vừa", 3: "Khó" };

// Topic-aware decoration (used when imageUrl is missing). Each entry maps
// topic-name keywords to a curated emoji pool + gradient pair so the mock
// placeholder visually hints at the subject. Keyword match is substring
// and case-insensitive on passage.topic.nameTopic.
const TOPIC_THEMES = [
  {
    keywords: ["crime", "tội phạm", "pháp luật", "law", "justice", "police", "legal"],
    emoji: ["⚖️", "🏛️", "🔍", "🚔", "👮", "🔒"],
    gradient: ["#1e293b", "#dc2626"],
  },
  {
    keywords: ["travel", "du lịch", "journey", "voyage", "flight", "tour"],
    emoji: ["✈️", "🏝️", "🗺️", "🏖️", "🚆", "🗽"],
    gradient: ["#0ea5e9", "#06b6d4"],
  },
  {
    keywords: ["food", "ẩm thực", "cuisine", "cooking", "restaurant"],
    emoji: ["🍔", "🍜", "🍕", "🍣", "🥗", "🍰"],
    gradient: ["#f97316", "#fbbf24"],
  },
  {
    keywords: ["tech", "công nghệ", "technology", "computer", "software", "digital"],
    emoji: ["💻", "🤖", "📱", "🔬", "⚙️", "🛸"],
    gradient: ["#1e40af", "#3b82f6"],
  },
  {
    keywords: ["health", "sức khỏe", "medical", "medicine", "wellness"],
    emoji: ["⚕️", "💊", "🏥", "🧘", "🏃", "🩺"],
    gradient: ["#10b981", "#34d399"],
  },
  {
    keywords: ["business", "kinh doanh", "finance", "economy", "money", "market"],
    emoji: ["💼", "📊", "💰", "🏢", "📈", "💹"],
    gradient: ["#1e3a8a", "#f59e0b"],
  },
  {
    keywords: ["history", "lịch sử", "ancient", "war", "medieval"],
    emoji: ["🏺", "🏰", "📜", "⚔️", "🗿", "🏯"],
    gradient: ["#7c2d12", "#a16207"],
  },
  {
    keywords: ["sport", "thể thao", "athlete", "football", "basketball"],
    emoji: ["⚽", "🏀", "🎾", "🏐", "🥇", "🏆"],
    gradient: ["#16a34a", "#84cc16"],
  },
  {
    keywords: ["art", "nghệ thuật", "music", "painting", "design"],
    emoji: ["🎨", "🎵", "🎭", "🎬", "📸", "🖼️"],
    gradient: ["#a855f7", "#ec4899"],
  },
  {
    keywords: ["science", "khoa học", "physics", "chemistry", "biology"],
    emoji: ["🔬", "🧪", "🌌", "🧬", "⚛️", "🔭"],
    gradient: ["#6366f1", "#a855f7"],
  },
  {
    keywords: ["environment", "môi trường", "nature", "climate", "ocean"],
    emoji: ["🌳", "🌊", "🐋", "🌍", "🍃", "🌲"],
    gradient: ["#10b981", "#3b82f6"],
  },
  {
    keywords: ["education", "giáo dục", "school", "university", "study", "academic"],
    emoji: ["🎓", "📚", "✏️", "🏫", "🔔", "📝"],
    gradient: ["#4f46e5", "#7c3aed"],
  },
  {
    keywords: ["animal", "động vật", "wildlife", "pet"],
    emoji: ["🐾", "🦁", "🐕", "🦋", "🐦", "🐠"],
    gradient: ["#ca8a04", "#65a30d"],
  },
  {
    keywords: ["city", "thành phố", "urban", "town"],
    emoji: ["🌆", "🏙️", "🌃", "🚕", "🏗️", "🌉"],
    gradient: ["#6366f1", "#a855f7"],
  },
];
const FALLBACK_THEMES = [
  { emoji: ["📖", "🌟", "💡", "🎯", "🔮", "🧩"], gradient: ["#6366f1", "#a855f7"] },
  { emoji: ["📚", "✏️", "📝", "🗒️"], gradient: ["#0ea5e9", "#22c55e"] },
];

function hashId(id) {
  if (!id) return 0;
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}

function themeFor(passage) {
  const topic = (passage?.topic?.nameTopic ?? "").toLowerCase().trim();
  for (const theme of TOPIC_THEMES) {
    if (theme.keywords.some((kw) => topic.includes(kw))) return theme;
  }
  // Stable fallback selection by id so the same passage keeps its decoration.
  const h = hashId(passage?.idClozePassage);
  return FALLBACK_THEMES[h % FALLBACK_THEMES.length];
}

function emojiFor(passage) {
  if (!passage) return "📖";
  const theme = themeFor(passage);
  return theme.emoji[hashId(passage.idClozePassage) % theme.emoji.length];
}

function gradientFor(passage) {
  if (!passage) return FALLBACK_THEMES[0].gradient;
  return themeFor(passage).gradient;
}

const FILTER_OPTIONS = [
  { label: "Tất cả", value: "all" },
  { label: "Dễ", value: "1" },
  { label: "Vừa", value: "2" },
  { label: "Khó", value: "3" },
];

/**
 * PlayerCard — MP-styled cloze body. Renders passage text with inline
 * blank inputs (each labelled "Blank N" beneath) plus an optional word-bank
 * row at the bottom for tap-to-fill.
 */
function PlayerCard({
  passageText,
  blanks,
  answers,
  results,
  disabled,
  filled,
  totalBlanks,
  pct,
  wordBank,
  usedWords,
  onChange,
  onPickWord,
}) {
  const parts = passageText.split(/(\{\{\s*\d+\s*\}\})/g);
  const resultByBlank = results
    ? Object.fromEntries(results.map((r) => [r.idClozeBlank, r]))
    : {};

  return (
    <article className="rounded-3xl border-2 border-[#e6e6ed] bg-white p-5 shadow-[0_4px_0_#e6e6ed] sm:p-6">
      <header className="mb-5 flex items-center justify-between gap-4">
        <h2 className="font-heading text-base font-extrabold text-[#1e1b4b]">
          Hoàn thành bài đọc điền khuyết
        </h2>
        <span className="whitespace-nowrap text-xs font-bold text-[#64748b]">
          {filled} / {totalBlanks} hoàn thành
        </span>
      </header>
      <div className="mb-6 h-2 overflow-hidden rounded-full bg-[#e2e8f0]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#6366f1] to-[#a855f7] transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>

      <p className="text-[15px] leading-10 text-[#334155] font-body">
        {parts.map((part, i) => {
          const match = part.match(/^\{\{\s*(\d+)\s*\}\}$/);
          if (!match) return <span key={i}>{part}</span>;
          const position = parseInt(match[1], 10);
          const blank = blanks.find((b) => b.position === position) || {
            idClozeBlank: `blank-${position}`,
            position,
          };
          const value = answers[blank.idClozeBlank] ?? "";
          const trimmed = value.trim();
          const showFeedback = disabled && resultByBlank[blank.idClozeBlank];
          const r = resultByBlank[blank.idClozeBlank];

          let icon = null;
          if (showFeedback) {
            icon = r.isCorrect ? (
              <CheckCircleTwoTone twoToneColor="#52c41a" className="ml-1" />
            ) : (
              <CloseCircleTwoTone twoToneColor="#ff4d4f" className="ml-1" />
            );
          }

          return (
            <span
              key={`blank-${position}-${i}`}
              className="mx-1.5 inline-flex items-center align-baseline my-1"
            >
              <span
                className={`inline-flex items-center rounded-xl border-2 px-2.5 py-1 shadow-sm transition-all bg-white ${
                  trimmed
                    ? "border-indigo-500 shadow-indigo-100"
                    : "border-slate-200"
                } ${
                  showFeedback
                    ? r?.isCorrect
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-red-400 bg-red-50"
                    : ""
                }`}
              >
                <span className="mr-1.5 rounded-lg bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 font-heading text-[11px] font-black text-indigo-700">
                  ({position})
                </span>
                <input
                  aria-label={`Ô trống (${position})`}
                  value={value}
                  disabled={disabled}
                  onChange={(e) => onChange(blank.idClozeBlank, e.target.value)}
                  placeholder="điền từ..."
                  className="w-28 border-0 bg-transparent px-1 text-center font-heading text-sm font-extrabold text-[#1e1b4b] outline-none"
                />
                {icon}
              </span>
              {showFeedback && !r?.isCorrect && r?.correctAnswer && (
                <span className="ml-1.5 text-xs font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
                  ✓ {r.correctAnswer}
                </span>
              )}
            </span>
          );
        })}
      </p>

      {wordBank.length > 0 && !disabled && (
        <div className="mt-6 border-t-2 border-[#f1f2f6] pt-5">
          <div className="mb-3 flex items-center gap-2">
            <span className="rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
              Word bank
            </span>
            <span className="text-xs text-[#64748b]">
              {usedWords.size}/{wordBank.length} đã dùng · chạm để điền vào ô
              trống
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {wordBank.map((word) => {
              const used = usedWords.has(word);
              const base =
                "rounded-full px-4 py-2 text-sm font-extrabold border-2 transition select-none";
              const cls = used
                ? `${base} bg-[#eef2ff] border-[#6366f1] text-[#4338ca] opacity-60 line-through cursor-default pointer-events-none`
                : `${base} bg-white border-[#e6e6ed] text-slate-700 hover:border-[#6366f1] hover:bg-[#fafafc] active:translate-y-[1px]`;
              return (
                <button
                  key={word}
                  type="button"
                  onClick={() => onPickWord(word)}
                  aria-label={`Word ${word}`}
                  aria-pressed={used}
                  className={cls}
                >
                  {word}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </article>
  );
}

/**
 * ClozeTabContent — MagicPath-styled list + player + result views.
 *
 * Owns the attempt lifecycle for the cloze tab.
 *
 * Props:
 *   - passages: array of ClozePassage rows (from getClozePassagesAPI).
 *   - loading: boolean — shows spinner in list view while passages fetch.
 *   - wordBank: string[] — chips shown below the player for tap-to-fill UX.
 */
const ClozeTabContent = ({
  passages = [],
  loading = false,
  wordBank = [],
  onPassageCompleted,
}) => {
  const [view, setView] = useState("list"); // 'list' | 'player'
  const [activeFilter, setActiveFilter] = useState("all");
  const [selectedPassage, setSelectedPassage] = useState(null);
  const [passageDetail, setPassageDetail] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [booting, setBooting] = useState(false);
  // Tracks the in-flight target id. Blocks re-entry (double-click) and lets
  // stale responses (from a previous passage the user backed out of) be
  // discarded silently. Set on openPlayer/playAgain, cleared on completion.
  const inflightRef = useRef(null);

  const visible = useMemo(
    () =>
      passages.filter(
        (p) =>
          activeFilter === "all" || String(p.difficulty ?? 1) === activeFilter,
      ),
    [passages, activeFilter],
  );

  const usedWords = useMemo(() => {
    const s = new Set();
    for (const v of Object.values(answers)) {
      if (v && typeof v === "string") s.add(v);
    }
    return s;
  }, [answers]);

  // Priority: passage's own generated word bank > attempt word bank > topic seeds wordBank
  const effectiveWordBank = useMemo(() => {
    if (passageDetail?.wordBank && passageDetail.wordBank.length > 0) {
      return passageDetail.wordBank;
    }
    if (attempt?.wordBank && attempt.wordBank.length > 0) {
      return attempt.wordBank;
    }
    return wordBank ?? [];
  }, [passageDetail?.wordBank, attempt?.wordBank, wordBank]);

  // Click a passage card → fetch detail + start attempt.
  const openPlayer = async (passage) => {
    const targetId = passage.idClozePassage;
    // Lock: ignore re-entry while another boot is in flight.
    if (inflightRef.current) return;
    inflightRef.current = targetId;

    setSelectedPassage(passage);
    setPassageDetail(null);
    setAttempt(null);
    setAnswers({});
    setResult(null);
    setBooting(true);
    setView("player");
    try {
      const detailRes = await getClozePassageDetailAPI(targetId);
      if (inflightRef.current !== targetId) return; // user clicked another / backed out
      const detail = detailRes?.data ?? detailRes;
      setPassageDetail(detail);

      const attRes = await startClozeAttemptAPI(targetId);
      if (inflightRef.current !== targetId) return; // stale after detail
      const att = attRes?.data ?? attRes;
      if (!att) throw new Error("Empty attempt payload");
      setAttempt({
        idClozeAttempt: att.idClozeAttempt,
        blanks: att.blanks,
        wordBank: att.wordBank,
      });
    } catch (e) {
      if (inflightRef.current !== targetId) return;
      message.error(
        e?.response?.data?.message ?? "Không thể bắt đầu bài cloze",
      );
      // Roll back to list on hard error.
      setView("list");
      setSelectedPassage(null);
    } finally {
      if (inflightRef.current === targetId) {
        setBooting(false);
        inflightRef.current = null;
      }
    }
  };

  const handleChange = (id, value) => {
    if (result) return;
    setAnswers((p) => ({ ...p, [id]: value }));
  };
  const handlePickWord = (word) => {
    if (!attempt || result) return;
    const blanks = attempt.blanks ?? [];
    const sorted = [...blanks].sort((a, b) => a.position - b.position);
    const target = sorted.find((b) => !answers[b.idClozeBlank]);
    if (!target) {
      message.info("Đã điền hết các chỗ trống");
      return;
    }
    setAnswers((p) => ({ ...p, [target.idClozeBlank]: word }));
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
      onPassageCompleted?.(payload);
    } catch {
      message.error("Không thể nộp bài");
    } finally {
      setSubmitting(false);
    }
  };

  const playAgain = async () => {
    if (!selectedPassage) return;
    const targetId = selectedPassage.idClozePassage;
    if (inflightRef.current) return; // boot already in flight
    inflightRef.current = targetId;
    setResult(null);
    setAnswers({});
    setAttempt(null);
    try {
      const attRes = await startClozeAttemptAPI(targetId);
      if (inflightRef.current !== targetId) return;
      const att = attRes?.data ?? attRes;
      if (!att) throw new Error("Empty attempt payload");
      setAttempt({
        idClozeAttempt: att.idClozeAttempt,
        blanks: att.blanks,
        wordBank: att.wordBank,
      });
    } catch {
      if (inflightRef.current === targetId) {
        message.error("Không thể tạo attempt mới");
      }
    } finally {
      if (inflightRef.current === targetId) {
        inflightRef.current = null;
      }
    }
  };

  const backToList = () => {
    // Cancel any in-flight boot — its setState calls will be no-ops via the
    // inflightRef mismatch check.
    inflightRef.current = null;
    setView("list");
    setSelectedPassage(null);
    setPassageDetail(null);
    setAttempt(null);
    setAnswers({});
    setResult(null);
  };

  const totalBlanks = attempt?.blanks?.length ?? 0;
  const filled = Object.values(answers).filter((v) => v && v.trim()).length;
  const pct = totalBlanks > 0 ? Math.round((filled / totalBlanks) * 100) : 0;
  const canSubmit = filled > 0 && !result && !!attempt;

  return (
    <div className="space-y-5">
      <AnimatePresence mode="wait">
        {view === "list" ? (
          <motion.section
            key="cloze-list"
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={{ duration: 0.18 }}
            className="space-y-5"
          >
            <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1">
                <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
                  Cloze · Practice in passage
                </span>
                <h3 className="font-heading text-2xl font-black tracking-tight text-[#1e1b4b]">
                  Luyện Cloze
                </h3>
                <p className="text-sm text-[#64748b]">
                  {passages.length} passage{passages.length === 1 ? "" : ""} ·
                  chọn để bắt đầu
                </p>
              </div>
              <SegmentedToggle
                options={FILTER_OPTIONS}
                value={activeFilter}
                onChange={setActiveFilter}
                size="sm"
                className="shrink-0"
              />
            </header>

            {loading ? (
              <div className="flex justify-center py-12">
                <Spin size="large" />
              </div>
            ) : visible.length === 0 ? (
              <div className="rounded-3xl border-2 border-dashed border-[#e6e6ed] bg-white p-10 text-center">
                <span className="mb-3 block text-5xl" role="img" aria-label="empty">
                  📭
                </span>
                <h3 className="font-heading text-xl font-extrabold text-[#1e1b4b]">
                  {activeFilter === "all"
                    ? "Chưa có passage nào"
                    : "Không có passage khớp bộ lọc"}
                </h3>
                <p className="mt-1 text-sm text-[#64748b]">
                  {activeFilter === "all"
                    ? "Admin chưa tạo cloze passage cho chủ đề này."
                    : "Thử chọn mức độ khác."}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {visible.map((p) => {
                  const gradient = gradientFor(p);
                  const emoji = emojiFor(p);
                  return (
                    <article
                      key={p.idClozePassage}
                      className="overflow-hidden rounded-3xl border-2 border-[#e6e6ed] bg-white shadow-[0_4px_0_#e6e6ed] transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
                    >
                      {p.imageUrl ? (
                        <div className="h-32 w-full overflow-hidden">
                          <img
                            src={p.imageUrl}
                            alt={`Ảnh minh họa ${p.title}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : (
                        <div
                          className="relative flex h-32 items-center justify-center text-5xl"
                          style={{
                            background: `linear-gradient(135deg, ${gradient[0]}99, ${gradient[1]}99)`,
                          }}
                          role="img"
                          aria-label={`Ảnh minh họa ${p.title}`}
                        >
                          <span aria-hidden="true">{emoji}</span>
                          <span
                            aria-hidden="true"
                            className="absolute bottom-1.5 right-3 font-heading text-xs font-extrabold uppercase tracking-wider text-white/80"
                          >
                            Ảnh minh họa
                          </span>
                        </div>
                      )}
                      <div className="p-5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                              DIFFICULTY_STYLES[p.difficulty ?? 1] ??
                              DIFFICULTY_STYLES[1]
                            }`}
                          >
                            {DIFFICULTY_LABEL[p.difficulty ?? 1] ?? "Dễ"}
                          </span>
                          <span className="text-xs text-[#64748b]">
                            {p._count?.blanks ?? "?"} chỗ trống
                          </span>
                        </div>
                        <h4 className="mt-3 font-heading text-lg font-extrabold text-[#1e1b4b]">
                          {p.title}
                        </h4>
                        {p.topic?.nameTopic && (
                          <p className="mt-1 text-xs text-[#64748b]">
                            {p.topic.nameTopic}
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => openPlayer(p)}
                          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#6366f1] px-4 py-3 font-heading text-sm font-extrabold text-white shadow-[0_3px_0_#4338ca] transition-all hover:bg-[#5558dc] active:translate-y-[2px] active:shadow-none"
                        >
                          Bắt đầu →
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </motion.section>
        ) : (
          <motion.section
            key="cloze-player"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={{ duration: 0.18 }}
            className="space-y-4"
          >
            <header className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={backToList}
                  className="inline-flex items-center gap-1 rounded-xl px-2 py-2 text-sm font-bold text-[#6366f1] transition-colors hover:bg-[#eef2ff]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Quay lại
                </button>
                <span className="rounded-full bg-[#eef2ff] px-3 py-1 text-xs font-bold text-[#4f46e5]">
                  {result ? "Hoàn thành" : "Đang làm"}
                </span>
              </div>
              <h1 className="font-heading text-xl font-black tracking-tight text-[#1e1b4b]">
                {selectedPassage?.title ?? "Đang tải…"}
              </h1>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                    DIFFICULTY_STYLES[selectedPassage?.difficulty ?? 1] ??
                    DIFFICULTY_STYLES[1]
                  }`}
                >
                  {DIFFICULTY_LABEL[selectedPassage?.difficulty ?? 1] ?? "Dễ"}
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

            {(() => {
              const activeImageUrl = passageDetail?.imageUrl || selectedPassage?.imageUrl;
              if (!activeImageUrl) return null;
              return (
                <figure className="overflow-hidden rounded-3xl border-2 border-[#e6e6ed] bg-white p-3 shadow-[0_2px_0_#e6e6ed]">
                  <div className="relative overflow-hidden rounded-2xl">
                    <img
                      src={activeImageUrl}
                      alt={`Ảnh ngữ cảnh: ${selectedPassage?.title}`}
                      className="h-56 max-h-72 w-full object-cover"
                    />
                    <span className="absolute bottom-3 left-3 rounded-full bg-slate-900/75 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                      📷 Ngữ cảnh bài đọc
                    </span>
                  </div>
                  <figcaption className="mt-2 text-center text-xs text-[#94a3b8]">
                    Ngữ cảnh: {selectedPassage?.title}
                  </figcaption>
                </figure>
              );
            })()}

            {booting || !selectedPassage || !passageDetail || !attempt ? (
              <div className="flex justify-center py-10">
                <Spin />
              </div>
            ) : (
              <PlayerCard
                passageText={passageDetail.passageText}
                blanks={attempt.blanks}
                answers={answers}
                results={result?.results}
                disabled={!!result}
                filled={filled}
                totalBlanks={totalBlanks}
                pct={pct}
                wordBank={effectiveWordBank}
                usedWords={usedWords}
                onChange={handleChange}
                onPickWord={handlePickWord}
              />
            )}

            {!result && attempt && (
              <button
                type="button"
                onClick={submit}
                disabled={!canSubmit || submitting}
                className="w-full rounded-2xl bg-[#6366f1] px-4 py-3.5 text-sm font-extrabold text-white shadow-[0_4px_0_#4338ca] transition-all hover:bg-[#5558dc] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span className="inline-flex items-center justify-center gap-2">
                  {submitting ? (
                    <RotateCcw
                      className="h-4 w-4 animate-spin"
                      aria-hidden="true"
                    />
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
                passageTitle={selectedPassage?.title}
                onPlayAgain={playAgain}
                onBackToList={backToList}
              />
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ClozeTabContent;
