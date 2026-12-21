import React, { useEffect, useState } from "react";
import { Award, ChevronDown, ClipboardList, TrendingUp, Zap } from "lucide-react";
import { Card } from "./resultUI";
import { CriteriaIconBadge } from "@/components/ui/AppIcons";
import { getResultBreakdownAPI } from "@/services/apiDoTest";

const SKILL_LABEL = {
  READING: "Reading",
  LISTENING: "Listening",
  WRITING: "Writing",
  SPEAKING: "Speaking",
};

const KIND_LABEL = {
  per_question_type: "Phân tích theo dạng câu hỏi",
  per_task_type: "Phân tích theo phần thi",
  per_part: "Phân tích theo Part",
};

const QUESTION_TYPE_LABEL = {
  TRUE_FALSE_NOT_GIVEN: "True / False / Not Given",
  YES_NO_NOT_GIVEN: "Yes / No / Not Given",
  MATCHING_HEADING: "Matching Heading",
  MATCHING_INFORMATION: "Matching Information",
  MATCHING_FEATURES: "Matching Features",
  MATCHING_SENTENCE_ENDINGS: "Matching Sentence Endings",
  SENTENCE_COMPLETION: "Sentence Completion",
  SUMMARY_COMPLETION: "Summary Completion",
  NOTE_COMPLETION: "Note Completion",
  TABLE_COMPLETION: "Table Completion",
  FLOW_CHART_COMPLETION: "Flow Chart Completion",
  DIAGRAM_LABELING: "Diagram Labeling",
  SHORT_ANSWER: "Short Answer",
  MULTIPLE_CHOICE: "Multiple Choice",
  TASK1: "Task 1 (Mô tả biểu đồ / thư)",
  TASK2: "Task 2 (Bài luận Essay)",
  PART1: "Part 1 (Giới thiệu & phỏng vấn)",
  PART2: "Part 2 (Nói độc thoại 2 phút)",
  PART3: "Part 3 (Thảo luận chuyên sâu)",
};

export function bandTone(score) {
  if (score >= 7) return { text: "text-[#047857]", bg: "bg-[#d1fae5]", bar: "#10b981", border: "border-[#a7f3d0]" };
  if (score >= 5.5) return { text: "text-[#4338ca]", bg: "bg-[#eef2ff]", bar: "#6366f1", border: "border-[#c7d2fe]" };
  if (score >= 4) return { text: "text-[#b45309]", bg: "bg-[#fef3c7]", bar: "#f59e0b", border: "border-[#fde68a]" };
  return { text: "text-[#b91c1c]", bg: "bg-[#fee2e2]", bar: "#ef4444", border: "border-[#fecaca]" };
}

export function BreakdownCard({ idTestResult, enabled = true }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  useEffect(() => {
    if (!idTestResult || !enabled) return undefined;
    let mounted = true;
    setLoading(true);
    setErr(null);
    getResultBreakdownAPI(idTestResult)
      .then((res) => {
        if (!mounted) return;
        setData(res?.data || res);
      })
      .catch((e) => {
        if (!mounted) return;
        setErr(e?.response?.data?.message || "Không tải được phân tích");
      })
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [idTestResult, enabled]);

  if (!enabled) return null;
  if (loading) {
    return (
      <Card className="p-5">
        <div className="h-5 w-48 bg-slate-200 rounded-lg animate-pulse mb-3" />
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="h-16 bg-slate-100 rounded-2xl animate-pulse" />
          <div className="h-16 bg-slate-100 rounded-2xl animate-pulse" />
        </div>
      </Card>
    );
  }

  if (err || !data || !data.breakdown || data.breakdown.length === 0) {
    return null;
  }

  const skillLabel = SKILL_LABEL[data.skillType] || data.skillType;
  const kindLabel = KIND_LABEL[data.kind] || "Phân tích";
  const isScoreKind = data.kind !== "per_question_type";

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-base font-black text-[#1e1b4b] leading-tight">
              {kindLabel}
            </h2>
            <p className="text-xs text-[#64748b] mt-0.5">
              Tổng hợp điểm mạnh và điểm cần cải thiện ({skillLabel})
            </p>
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        {data.breakdown.map((row) => {
          const label = QUESTION_TYPE_LABEL[row.questionType] || row.questionType;
          const value = isScoreKind ? (row.avgScore ?? 0) : (row.accuracy ?? 0);
          const max = isScoreKind ? 9 : 100;
          const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
          const color = pct >= 70 ? "#059669" : pct >= 50 ? "#d97706" : "#e11d48";
          const pillBg = pct >= 70 ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : pct >= 50 ? "bg-amber-50 text-amber-800 border border-amber-200" : "bg-rose-50 text-rose-700 border border-rose-200";

          return (
            <div
              key={row.questionType}
              className="rounded-2xl border border-indigo-100/90 bg-gradient-to-br from-slate-50/90 to-indigo-50/35 p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#1e1b4b] truncate">{label}</span>
                <span className={`px-2 py-0.5 rounded-lg text-xs font-black shrink-0 ${pillBg}`}>
                  {isScoreKind ? `Band ${value.toFixed(1)}` : `${row.correct}/${row.total} (${row.accuracy}%)`}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-200/85 ring-1 ring-inset ring-slate-300/60 overflow-hidden p-[2px]">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, background: color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export function CriteriaOverviewGrid({ criteria = [], title = "4 tiêu chí chấm điểm IELTS" }) {
  if (!criteria || criteria.length === 0) return null;
  const cleanTitle = title.replace(/^[^\p{L}\p{N}]+/u, "").trim();
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2.5 mb-3.5">
        <span className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
          <Award className="w-4 h-4" />
        </span>
        <h2 className="text-base font-black text-[#1e1b4b]">{cleanTitle}</h2>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        {criteria.map((c) => {
          const tone = bandTone(c.score ?? 0);
          const pct = Math.min(100, Math.max(0, ((c.score ?? 0) / 9) * 100));
          return (
            <div
              key={c.key || c.name}
              className={`rounded-2xl border-2 ${tone.border} bg-gradient-to-br from-white to-slate-50/90 p-4 space-y-2.5`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CriteriaIconBadge criteriaKey={c.key} />
                  <span className="font-extrabold text-sm text-[#1e1b4b] truncate">{c.name}</span>
                </div>
                <span className={`px-2.5 py-1 rounded-xl text-sm font-black shrink-0 ${tone.bg} ${tone.text}`}>
                  {(c.score ?? 0).toFixed(1)}
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-3 rounded-full bg-slate-200/85 ring-1 ring-inset ring-slate-300/60 overflow-hidden p-[2px]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${pct}%`, background: tone.bar }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-bold text-slate-400 tabular-nums px-0.5">
                  <span>0</span>
                  <span>3.0</span>
                  <span>6.0</span>
                  <span>9.0</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export function CriteriaList({ criteria, title = "Đánh giá chi tiết từng tiêu chí" }) {
  const [open, setOpen] = useState(0);
  const list = criteria || [];
  if (list.length === 0) return null;
  const cleanTitle = title.replace(/^[^\p{L}\p{N}]+/u, "").trim();
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2.5 mb-3.5">
        <span className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
          <Award className="w-4 h-4" />
        </span>
        <h2 className="text-base font-black text-[#1e1b4b]">{cleanTitle}</h2>
      </div>
      <div className="space-y-2.5">
        {list.map((c, i) => {
          const tone = bandTone(c.score ?? 0);
          return (
            <div
              key={c.key || c.name}
              className="rounded-2xl border-2 border-[#e6e6ed] overflow-hidden bg-white"
            >
              <button
                type="button"
                onClick={() => setOpen(open === i ? -1 : i)}
                className="w-full flex items-center justify-between p-4 hover:bg-[#f8f8fc] transition-colors text-left cursor-pointer"
              >
                <span className="flex items-center gap-2.5 font-extrabold text-[#1e1b4b] text-sm">
                  <CriteriaIconBadge criteriaKey={c.key} />
                  <span>{c.name}</span>
                </span>
                <span className="flex items-center gap-2.5 shrink-0">
                  <span className={`px-2.5 py-0.5 rounded-xl font-black text-sm ${tone.bg} ${tone.text}`}>
                    {(c.score ?? 0).toFixed(1)} / 9.0
                  </span>
                  <ChevronDown className={`w-4 h-4 text-[#94a3b8] transition-transform ${open === i ? "rotate-180" : ""}`} />
                </span>
              </button>
              {open === i && (
                <div className="px-4 pb-4 pt-1 text-sm text-[#475569] leading-relaxed border-t border-[#f1f5f9]">
                  {c.text || "Chưa có nhận xét chi tiết cho tiêu chí này."}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

export function Corrections({ corrections, title = "Sửa lỗi & gợi ý cải thiện" }) {
  const list = corrections || [];
  if (list.length === 0) return null;
  const cleanTitle = title.replace(/^[^\p{L}\p{N}]+/u, "").trim();
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2.5 mb-3.5">
        <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
          <Zap className="w-4 h-4" />
        </span>
        <h2 className="text-base font-black text-[#1e1b4b]">{cleanTitle}</h2>
      </div>
      <div className="space-y-3.5">
        {list.map((c, i) => (
          <div key={i} className="rounded-2xl border-2 border-[#e6e6ed] p-4 bg-[#fafafc]">
            <span
              className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold mb-3 ${
                c.type === "Grammar"
                  ? "bg-[#fee2e2] text-[#b91c1c]"
                  : "bg-[#eef2ff] text-[#4338ca]"
              }`}
            >
              {c.type}
            </span>
            <div className="grid md:grid-cols-2 gap-3 mb-3">
              <div className="bg-[#fef2f2] rounded-xl border-2 border-[#fecaca] p-3">
                <p className="text-[11px] font-bold uppercase text-[#b91c1c] mb-1">Lỗi sai</p>
                <p className="text-sm text-[#475569] line-through decoration-[#f87171] decoration-2">
                  {c.mistake}
                </p>
              </div>
              <div className="bg-[#f0fdf4] rounded-xl border-2 border-[#bbf7d0] p-3">
                <p className="text-[11px] font-bold uppercase text-[#047857] mb-1">Gợi ý sửa</p>
                <p className="text-sm text-[#334155] font-medium">{c.correct}</p>
              </div>
            </div>
            {c.explanation && (
              <div className="bg-[#eff6ff] rounded-xl border-2 border-[#bfdbfe] p-3 text-sm text-[#475569]">
                <span className="font-bold text-[#1d4ed8]">Giải thích: </span>
                {c.explanation}
              </div>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

export function ObjectiveAnswerList({ rows = [] }) {
  const [filter, setFilter] = useState("all");

  const correctCount = rows.filter((r) => r.status === "correct").length;
  const wrongCount = rows.filter((r) => r.status === "incorrect").length;
  const blankCount = rows.filter((r) => r.status === "unanswered").length;

  const filtered =
    filter === "all" ? rows : rows.filter((r) => r.status === filter);

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base font-black text-[#1e1b4b] flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-indigo-600" />
            Chi tiết câu hỏi &amp; đáp án
          </h2>
          <p className="text-xs text-[#64748b] mt-0.5">
            Đối chiếu từng câu hỏi, câu trả lời của bạn và đáp án đúng
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: `Tất cả (${rows.length})`, active: "bg-[#6366f1] text-white border-[#6366f1]" },
            { id: "incorrect", label: `Sai (${wrongCount})`, active: "bg-[#ef4444] text-white border-[#ef4444]" },
            { id: "correct", label: `Đúng (${correctCount})`, active: "bg-[#10b981] text-white border-[#10b981]" },
            { id: "unanswered", label: `Bỏ trống (${blankCount})`, active: "bg-[#64748b] text-white border-[#64748b]" },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilter(btn.id)}
              className={`px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold transition ${
                filter === btn.id
                  ? btn.active
                  : "bg-white text-[#64748b] border-[#e6e6ed] hover:border-[#6366f1]"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#e6e6ed] bg-[#fafafc] p-6 text-center text-sm text-[#64748b]">
          Không có câu hỏi nào thuộc mục lọc này.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((row) => {
            const isCorrect = row.status === "correct";
            const isBlank = row.status === "unanswered";
            return (
              <div
                key={row.id}
                className={`rounded-2xl border-2 p-4 space-y-2.5 ${
                  isCorrect
                    ? "bg-[#f0fdf4]/70 border-[#bbf7d0]"
                    : isBlank
                      ? "bg-[#f8fafc] border-[#e2e8f0]"
                      : "bg-[#fef2f2]/70 border-[#fecaca]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-xs font-black text-white ${
                        isCorrect ? "bg-[#10b981]" : isBlank ? "bg-[#64748b]" : "bg-[#ef4444]"
                      }`}
                    >
                      Câu {row.questionNumber}
                    </span>
                    {row.partName && (
                      <span className="px-2 py-0.5 rounded-lg bg-white border border-[#e6e6ed] text-[11px] font-bold text-[#475569]">
                        {row.partName}
                      </span>
                    )}
                    <span className="text-[11px] font-bold text-[#64748b]">
                      {row.questionTypeLabel}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                      isCorrect
                        ? "bg-[#d1fae5] text-[#047857]"
                        : isBlank
                          ? "bg-[#e2e8f0] text-[#475569]"
                          : "bg-[#fee2e2] text-[#b91c1c]"
                    }`}
                  >
                    {isCorrect ? "✓ Đúng" : isBlank ? "— Bỏ trống" : "✕ Sai"}
                  </span>
                </div>

                <p className="text-sm font-bold text-[#1e1b4b] leading-relaxed">
                  {row.questionText}
                </p>

                <div className="grid sm:grid-cols-2 gap-2.5 pt-1">
                  <div
                    className={`rounded-xl border px-3 py-2 text-xs ${
                      isCorrect
                        ? "bg-white border-[#a7f3d0]"
                        : isBlank
                          ? "bg-white border-[#e2e8f0]"
                          : "bg-white border-[#fecaca]"
                    }`}
                  >
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#64748b] mb-0.5">
                      Câu trả lời của bạn
                    </div>
                    <div
                      className={`font-bold text-sm ${
                        isCorrect
                          ? "text-[#047857]"
                          : isBlank
                            ? "text-[#94a3b8] italic"
                            : "text-[#b91c1c] line-through"
                      }`}
                    >
                      {row.userAnswer || "(Chưa trả lời)"}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#a7f3d0] bg-white px-3 py-2 text-xs">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#047857] mb-0.5">
                      Đáp án đúng
                    </div>
                    <div className="font-extrabold text-sm text-[#047857]">
                      {row.correctAnswer || "(Chưa có đáp án mẫu)"}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
