import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Eye,
  FolderPlus,
  ListPlus,
  PenLine,
  Plus,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import AppModal from "@/components/shared/AppModal";
import GrammarExercisesTab from "./GrammarExercisesTab";
import {
  normalizeCommonMistakes,
  normalizeExamples,
  parseExplanationBlocks,
} from "@/lib/grammarLesson";

const GRAMMAR_LEVEL_OPTIONS = [
  {
    value: "Low",
    label: "Cơ bản",
    cefr: "A2–B1",
    desc: "Nền tảng câu & thì cơ bản",
    activeClass: "border-[#10b981] bg-[#ecfdf5] text-[#047857] shadow-[0_3px_0_#10b981]",
    badgeClass: "bg-[#d1fae5] text-[#047857]",
    icon: "🌱",
  },
  {
    value: "Mid",
    label: "Trung cấp",
    cefr: "B1–B2",
    desc: "Cấu trúc cốt lõi IELTS 5.5–6.5",
    activeClass: "border-[#06b6d4] bg-[#ecfeff] text-[#0e7490] shadow-[0_3px_0_#06b6d4]",
    badgeClass: "bg-[#cffafe] text-[#0e7490]",
    icon: "🌿",
  },
  {
    value: "High",
    label: "Cao cấp",
    cefr: "B2–C1",
    desc: "Cấu trúc ghi điểm Band 7.0+",
    activeClass: "border-[#f59e0b] bg-[#fffbeb] text-[#b45309] shadow-[0_3px_0_#f59e0b]",
    badgeClass: "bg-[#fef3c7] text-[#b45309]",
    icon: "🔥",
  },
  {
    value: "Great",
    label: "Nâng cao",
    cefr: "C1–C2",
    desc: "Học thuật chuyên sâu Band 8.0+",
    activeClass: "border-[#fb7185] bg-[#fff1f2] text-[#be123c] shadow-[0_3px_0_#fb7185]",
    badgeClass: "bg-[#ffe4e6] text-[#be123c]",
    icon: "🏆",
  },
];

const QUICK_SNIPPETS = [
  {
    label: "+ Gạch đầu dòng",
    text: "\n• ",
  },
  {
    label: "+ Công thức",
    text: "\nCông thức:\n• Khẳng định: S + ...\n• Phủ định: S + ...\n• Nghi vấn: ... + S + ...?\n",
  },
  {
    label: "+ Cách dùng",
    text: "\nCách dùng trọng tâm trong IELTS:\n• Diễn tả ...\n• Dùng trong Writing Task 1/2 để ...\n",
  },
  {
    label: "+ Dấu hiệu",
    text: "\nDấu hiệu nhận biết:\n• ...\n",
  },
];

const FULL_TEMPLATE = `Định nghĩa & vai trò trong IELTS:
Nêu ngắn gọn bản chất điểm ngữ pháp này và lý do cần dùng trong Writing/Speaking.

Công thức cốt lõi:
• Khẳng định: S + ...
• Phủ định: S + ...
• Nghi vấn: ... + S + ...?

Lưu ý ghi điểm Band 7.0+:
• Kết hợp tự nhiên trong câu phức, tránh lạm dụng.`;

const EMPTY_EXAMPLE = () => ({ sentence: "", note: "" });
const EMPTY_MISTAKE = () => ({ wrong: "", right: "", explanation: "" });

function buildInitialDraft(initialGrammar) {
  if (!initialGrammar) {
    return {
      title: "",
      explanation: "",
      level: "Mid",
      categories: [],
      examples: [EMPTY_EXAMPLE()],
      commonMistakes: [EMPTY_MISTAKE()],
    };
  }
  const ex = normalizeExamples(initialGrammar.examples);
  const cm = normalizeCommonMistakes(initialGrammar.commonMistakes);
  return {
    title: initialGrammar.title || "",
    explanation: initialGrammar.explanation ?? initialGrammar.description ?? "",
    level: initialGrammar.level || "Mid",
    categories: Array.isArray(initialGrammar.categories)
      ? [...initialGrammar.categories]
      : [],
    examples: ex.length > 0 ? ex.map((item) => ({ sentence: item.sentence || "", note: item.note || "" })) : [EMPTY_EXAMPLE()],
    commonMistakes:
      cm.length > 0
        ? cm.map((item) => ({
            wrong: item.wrong || "",
            right: item.right || "",
            explanation: item.explanation || "",
          }))
        : [EMPTY_MISTAKE()],
  };
}

export function GrammarLessonEditorModal({
  open,
  mode = "create", // "create" | "edit"
  initialTab = "edit",
  initialGrammar = null,
  categories = [],
  busy = false,
  onClose,
  onSubmit,
  onExercisesChanged,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [draft, setDraft] = useState(() => buildInitialDraft(initialGrammar));
  const [exerciseCount, setExerciseCount] = useState(
    initialGrammar?.exerciseCount ?? 0
  );
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (open) {
      setDraft(buildInitialDraft(initialGrammar));
      setExerciseCount(initialGrammar?.exerciseCount ?? 0);
      setActiveTab(initialTab || "edit");
      setValidationError("");
    }
  }, [open, initialGrammar, initialTab]);

  const handleExercisesCountChange = useCallback(
    (count) => {
      setExerciseCount((prev) => (prev === count ? prev : count));
      if (initialGrammar?.id) {
        onExercisesChanged?.(initialGrammar.id, count);
      }
    },
    [initialGrammar?.id, onExercisesChanged]
  );

  const validExamples = useMemo(
    () =>
      draft.examples
        .map((e) => ({
          sentence: (e.sentence || "").trim(),
          note: (e.note || "").trim(),
        }))
        .filter((e) => e.sentence.length > 0)
        .map((e) => (e.note ? e : { sentence: e.sentence })),
    [draft.examples]
  );

  const validMistakes = useMemo(
    () =>
      draft.commonMistakes
        .map((m) => ({
          wrong: (m.wrong || "").trim(),
          right: (m.right || "").trim(),
          explanation: (m.explanation || "").trim(),
        }))
        .filter(
          (m) =>
            m.wrong.length > 0 &&
            m.right.length > 0 &&
            m.wrong.toLowerCase() !== m.right.toLowerCase()
        )
        .map((m) =>
          m.explanation
            ? {
                type: "error_correction",
                wrong: m.wrong,
                right: m.right,
                explanation: m.explanation,
              }
            : { type: "error_correction", wrong: m.wrong, right: m.right }
        ),
    [draft.commonMistakes]
  );

  const previewBlocks = useMemo(
    () => parseExplanationBlocks(draft.explanation || ""),
    [draft.explanation]
  );

  const levelInfo =
    GRAMMAR_LEVEL_OPTIONS.find((l) => l.value === draft.level) ||
    GRAMMAR_LEVEL_OPTIONS[1];

  const toggleCategory = (catId) => {
    setDraft((prev) => ({
      ...prev,
      categories: prev.categories.includes(catId)
        ? prev.categories.filter((id) => id !== catId)
        : [...prev.categories, catId],
    }));
  };

  const insertSnippet = (snippetText) => {
    setDraft((prev) => ({
      ...prev,
      explanation: `${prev.explanation}${prev.explanation && !prev.explanation.endsWith("\n") ? "\n" : ""}${snippetText.trimStart()}`,
    }));
  };

  const applyFullTemplate = () => {
    setDraft((prev) => ({
      ...prev,
      explanation: prev.explanation.trim()
        ? `${prev.explanation.trim()}\n\n${FULL_TEMPLATE}`
        : FULL_TEMPLATE,
    }));
  };

  const updateExample = (idx, field, value) => {
    setDraft((prev) => ({
      ...prev,
      examples: prev.examples.map((item, i) =>
        i === idx ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeExample = (idx) => {
    setDraft((prev) => {
      const next = prev.examples.filter((_, i) => i !== idx);
      return { ...prev, examples: next.length > 0 ? next : [EMPTY_EXAMPLE()] };
    });
  };

  const updateMistake = (idx, field, value) => {
    setDraft((prev) => ({
      ...prev,
      commonMistakes: prev.commonMistakes.map((item, i) =>
        i === idx ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeMistake = (idx) => {
    setDraft((prev) => {
      const next = prev.commonMistakes.filter((_, i) => i !== idx);
      return {
        ...prev,
        commonMistakes: next.length > 0 ? next : [EMPTY_MISTAKE()],
      };
    });
  };

  const handleSave = () => {
    if (!draft.title.trim()) {
      setValidationError("Vui lòng nhập tiêu đề chủ điểm ngữ pháp.");
      setActiveTab("edit");
      return;
    }
    if (!draft.explanation.trim()) {
      setValidationError("Vui lòng nhập nội dung lý thuyết giải thích.");
      setActiveTab("edit");
      return;
    }
    setValidationError("");
    onSubmit?.({
      id: initialGrammar?.id,
      title: draft.title.trim(),
      explanation: draft.explanation.trim(),
      level: draft.level,
      categories: draft.categories,
      examples: validExamples,
      commonMistakes: validMistakes,
    });
  };

  const isEdit = mode === "edit";

  return (
    <AppModal
      open={open}
      onClose={busy ? undefined : onClose}
      title={isEdit ? "Chỉnh sửa bài học Ngữ pháp" : "Tạo bài học Ngữ pháp mới"}
      subtitle="Soạn lý thuyết, ví dụ IELTS, lỗi sai thường gặp và xem trước trực tiếp như góc nhìn học viên"
      icon={isEdit ? "✏️" : "📘"}
      tone="indigo"
      size="2xl"
      closeOnBackdrop={!busy}
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#64748b]">
            <span
              className={`px-2.5 py-1 rounded-xl ${
                draft.title.trim() && draft.explanation.trim()
                  ? "bg-[#d1fae5] text-[#047857]"
                  : "bg-[#f1f5f9] text-[#64748b]"
              }`}
            >
              {draft.title.trim() && draft.explanation.trim() ? "✓ Đủ lý thuyết" : "Chưa đủ lý thuyết"}
            </span>
            <span className="px-2.5 py-1 rounded-xl bg-[#eef2ff] text-[#4338ca]">
              ✨ {validExamples.length} ví dụ
            </span>
            <span className="px-2.5 py-1 rounded-xl bg-[#fff1f2] text-[#be123c]">
              ⚠️ {validMistakes.length} lỗi sai
            </span>
            {draft.categories.length > 0 && (
              <span className="px-2.5 py-1 rounded-xl bg-[#ecfeff] text-[#0e7490]">
                📂 {draft.categories.length} danh mục
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={busy}
              className="px-4 py-2.5 rounded-2xl bg-white border-2 border-[#e6e6ed] text-xs font-extrabold text-[#64748b] hover:border-[#cbd5e1] transition cursor-pointer disabled:opacity-50"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={busy}
              className="px-5 py-2.5 rounded-2xl bg-[#6366f1] text-white text-xs font-extrabold uppercase tracking-wide shadow-[0_4px_0_#4338ca] hover:brightness-110 active:translate-y-[2px] active:shadow-[0_2px_0_#4338ca] transition cursor-pointer disabled:opacity-50"
            >
              {busy
                ? "Đang lưu..."
                : isEdit
                  ? "Lưu thay đổi"
                  : "Tạo bài học"}
            </button>
          </div>
        </div>
      }
    >
      {/* Mode Switch Tabs */}
      <div className="flex items-center justify-between gap-3 mb-5 pb-3 border-b-2 border-[#f1f1f6]">
        <div className="inline-flex p-1 rounded-2xl bg-[#f1f1f6] border border-[#e6e6ed]">
          <button
            type="button"
            onClick={() => setActiveTab("edit")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              activeTab === "edit"
                ? "bg-white text-[#4338ca] shadow-xs"
                : "text-[#64748b] hover:text-[#1e1b4b]"
            }`}
          >
            <PenLine className="w-3.5 h-3.5" />
            Soạn bài học
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("preview")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              activeTab === "preview"
                ? "bg-white text-[#4338ca] shadow-xs"
                : "text-[#64748b] hover:text-[#1e1b4b]"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Xem trước như học viên
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("exercises")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
              activeTab === "exercises"
                ? "bg-white text-[#4338ca] shadow-xs"
                : "text-[#64748b] hover:text-[#1e1b4b]"
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            Bài tập ({exerciseCount})
          </button>
        </div>

        <span className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold ${levelInfo.badgeClass}`}>
          {levelInfo.icon} {levelInfo.label} · {levelInfo.cefr}
        </span>
      </div>

      {validationError && (
        <div className="mb-4 rounded-2xl border-2 border-[#fda4af] bg-[#fff1f2] px-4 py-2.5 text-xs font-bold text-[#be123c] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {activeTab === "edit" ? (
        <div className="space-y-6">
          {/* 1. Basic info */}
          <section className="rounded-2xl border-2 border-[#e6e6ed] bg-[#fafafc] p-4 space-y-4">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-[#6366f1] text-white text-xs font-black flex items-center justify-center">
                1
              </span>
              <h3 className="text-sm font-black text-[#1e1b4b]">
                Thông tin chủ điểm & Phân loại
              </h3>
            </div>

            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#475569] mb-1.5">
                Tiêu đề bài học <span className="text-[#e11d48]">*</span>
              </label>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                placeholder="VD: Thì Hiện tại Hoàn thành (Present Perfect Tense)"
                className="w-full rounded-xl border-2 border-[#e6e6ed] bg-white px-3.5 py-2.5 text-sm font-bold text-[#1e1b4b] placeholder:text-[#94a3b8] outline-none focus:border-[#6366f1] transition"
              />
            </div>

            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[#475569] mb-1.5">
                Cấp độ CEFR / Band mục tiêu
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {GRAMMAR_LEVEL_OPTIONS.map((lv) => {
                  const selected = draft.level === lv.value;
                  return (
                    <button
                      key={lv.value}
                      type="button"
                      onClick={() => setDraft((p) => ({ ...p, level: lv.value }))}
                      className={`text-left rounded-2xl border-2 p-3 transition-all cursor-pointer ${
                        selected
                          ? lv.activeClass
                          : "border-[#e6e6ed] bg-white text-[#475569] hover:border-[#c7d2fe]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-base">{lv.icon}</span>
                        <span className="text-[10px] font-black uppercase opacity-80">
                          {lv.cefr}
                        </span>
                      </div>
                      <div className="text-xs font-black mt-1">{lv.label}</div>
                      <div className="text-[10px] font-medium opacity-80 mt-0.5 leading-snug">
                        {lv.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {categories.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-extrabold uppercase tracking-wider text-[#475569] flex items-center gap-1.5">
                    <FolderPlus className="w-3.5 h-3.5 text-[#6366f1]" />
                    Gán vào danh mục (chọn 1 hoặc nhiều)
                  </label>
                  <span className="text-[11px] font-semibold text-[#64748b]">
                    Đã chọn {draft.categories.length}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const active = draft.categories.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleCategory(cat.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold transition cursor-pointer ${
                          active
                            ? "border-[#6366f1] bg-[#eef2ff] text-[#4338ca]"
                            : "border-[#e6e6ed] bg-white text-[#64748b] hover:border-[#c7d2fe]"
                        }`}
                      >
                        <span>{active ? "✓" : "+"}</span>
                        <span>{cat.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* 2. Explanation */}
          <section className="rounded-2xl border-2 border-[#e6e6ed] bg-[#fafafc] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-[#6366f1] text-white text-xs font-black flex items-center justify-center">
                  2
                </span>
                <h3 className="text-sm font-black text-[#1e1b4b]">
                  Lý thuyết trọng tâm <span className="text-[#e11d48]">*</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={applyFullTemplate}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#eef2ff] text-[#4338ca] text-[11px] font-extrabold hover:bg-[#e0e7ff] transition cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                Chèn khung bài mẫu
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_SNIPPETS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => insertSnippet(s.text)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-[#e2e8f0] text-[11px] font-bold text-[#475569] hover:border-[#6366f1] hover:text-[#4338ca] transition cursor-pointer"
                >
                  {s.label}
                </button>
              ))}
            </div>

            <textarea
              rows={7}
              value={draft.explanation}
              onChange={(e) =>
                setDraft((p) => ({ ...p, explanation: e.target.value }))
              }
              placeholder="Viết lý thuyết ngắn gọn, tách đoạn bằng dòng trống và dùng dấu • hoặc - ở đầu dòng để tự tạo danh sách rõ ràng trên trang học..."
              className="w-full rounded-xl border-2 border-[#e6e6ed] bg-white px-3.5 py-3 text-sm text-[#1e1b4b] placeholder:text-[#94a3b8] leading-relaxed outline-none focus:border-[#6366f1] transition"
            />
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#64748b]">
              <span>Mẹo: Bắt đầu dòng bằng "• " hoặc "- " để hiển thị dạng danh sách gạch đầu dòng.</span>
              <span>{draft.explanation.trim().length} ký tự</span>
            </div>
          </section>

          {/* 3. Examples Builder */}
          <section className="rounded-2xl border-2 border-[#e6e6ed] bg-[#fafafc] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-[#10b981] text-white text-xs font-black flex items-center justify-center">
                  3
                </span>
                <div>
                  <h3 className="text-sm font-black text-[#1e1b4b]">
                    Ví dụ minh họa chuẩn IELTS
                  </h3>
                  <p className="text-[11px] text-[#64748b]">
                    Hiển thị trong khối “Ví dụ minh họa” của trang bài học (nên có 2–3 ví dụ)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    examples: [...p.examples, EMPTY_EXAMPLE()],
                  }))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#d1fae5] text-[#047857] text-xs font-extrabold hover:brightness-95 transition cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm ví dụ
              </button>
            </div>

            <div className="space-y-2.5">
              {draft.examples.map((ex, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border-2 border-[#e6e6ed] bg-white p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#047857]">
                      Ví dụ #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeExample(idx)}
                      className="text-xs font-bold text-[#94a3b8] hover:text-[#e11d48] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Xóa
                    </button>
                  </div>
                  <input
                    type="text"
                    value={ex.sentence}
                    onChange={(e) => updateExample(idx, "sentence", e.target.value)}
                    placeholder="Câu tiếng Anh (VD: Global temperatures have risen significantly since 1990.)"
                    className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3 py-2 text-xs font-semibold text-[#1e1b4b] placeholder:text-[#94a3b8] outline-none focus:border-[#10b981]"
                  />
                  <input
                    type="text"
                    value={ex.note}
                    onChange={(e) => updateExample(idx, "note", e.target.value)}
                    placeholder="Ghi chú ngữ cảnh / dịch nghĩa (tuỳ chọn, VD: Writing Task 1 — xu hướng kéo dài tới hiện tại)"
                    className="w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 text-xs text-[#475569] placeholder:text-[#94a3b8] outline-none focus:border-[#10b981]"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* 4. Common Mistakes Builder */}
          <section className="rounded-2xl border-2 border-[#e6e6ed] bg-[#fafafc] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-[#fb7185] text-white text-xs font-black flex items-center justify-center">
                  4
                </span>
                <div>
                  <h3 className="text-sm font-black text-[#1e1b4b]">
                    Lỗi sai thường gặp (Sai → Đúng)
                  </h3>
                  <p className="text-[11px] text-[#64748b]">
                    Giúp học viên tránh mất điểm tiêu chí GRA khi viết và nói
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setDraft((p) => ({
                    ...p,
                    commonMistakes: [...p.commonMistakes, EMPTY_MISTAKE()],
                  }))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#ffe4e6] text-[#be123c] text-xs font-extrabold hover:brightness-95 transition cursor-pointer shrink-0"
              >
                <ListPlus className="w-3.5 h-3.5" />
                Thêm lỗi sai
              </button>
            </div>

            <div className="space-y-2.5">
              {draft.commonMistakes.map((cm, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border-2 border-[#e6e6ed] bg-white p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#be123c]">
                      Lỗi thường gặp #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeMistake(idx)}
                      className="text-xs font-bold text-[#94a3b8] hover:text-[#e11d48] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Xóa
                    </button>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-2">
                    <div className="relative">
                      <span className="block text-[10px] font-extrabold uppercase text-[#e11d48] mb-1">
                        ❌ Câu sai
                      </span>
                      <input
                        type="text"
                        value={cm.wrong}
                        onChange={(e) => updateMistake(idx, "wrong", e.target.value)}
                        placeholder="VD: I have visited London last year."
                        className="w-full rounded-xl border border-[#fecdd3] bg-[#fff1f2]/50 px-3 py-2 text-xs font-semibold text-[#1e1b4b] placeholder:text-[#94a3b8] outline-none focus:border-[#e11d48]"
                      />
                    </div>
                    <div className="relative">
                      <span className="block text-[10px] font-extrabold uppercase text-[#047857] mb-1">
                        ✅ Câu đúng
                      </span>
                      <input
                        type="text"
                        value={cm.right}
                        onChange={(e) => updateMistake(idx, "right", e.target.value)}
                        placeholder="VD: I visited London last year."
                        className="w-full rounded-xl border border-[#a7f3d0] bg-[#ecfdf5]/50 px-3 py-2 text-xs font-semibold text-[#1e1b4b] placeholder:text-[#94a3b8] outline-none focus:border-[#10b981]"
                      />
                    </div>
                  </div>
                  <input
                    type="text"
                    value={cm.explanation}
                    onChange={(e) => updateMistake(idx, "explanation", e.target.value)}
                    placeholder="Giải thích ngắn (tuỳ chọn, VD: Có mốc thời gian quá khứ xác định 'last year' nên dùng Quá khứ đơn.)"
                    className="w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3 py-1.5 text-xs text-[#475569] placeholder:text-[#94a3b8] outline-none focus:border-[#6366f1]"
                  />
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : activeTab === "exercises" ? (
        <GrammarExercisesTab
          idGrammar={initialGrammar?.id}
          onCountChange={handleExercisesCountChange}
        />
      ) : (
        /* Live Student Lesson Preview */
        <div className="space-y-4">
          <div className="rounded-3xl bg-gradient-to-br from-[#6366f1] via-[#7c3aed] to-[#a855f7] p-6 text-white shadow-[0_4px_0_#4338ca]">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-white/20 border border-white/25">
                {levelInfo.icon} {levelInfo.label} · {levelInfo.cefr}
              </span>
              {draft.categories.map((cid) => {
                const cat = categories.find((c) => c.id === cid);
                return cat ? (
                  <span
                    key={cid}
                    className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/15"
                  >
                    📂 {cat.name}
                  </span>
                ) : null;
              })}
            </div>
            <h2
              className="text-2xl font-black"
              style={{ fontFamily: "Nunito, sans-serif" }}
            >
              {draft.title.trim() || "(Chưa nhập tiêu đề bài học)"}
            </h2>
          </div>

          <div className="rounded-3xl border-2 border-[#e6e6ed] bg-white p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-black text-[#1e1b4b]">
              <BookOpen className="w-4 h-4 text-[#6366f1]" />
              Lý thuyết trọng tâm
            </div>
            {previewBlocks.length === 0 ? (
              <p className="text-xs italic text-[#94a3b8]">
                Chưa có nội dung lý thuyết.
              </p>
            ) : (
              <div className="space-y-2.5 text-sm text-[#334155] leading-relaxed">
                {previewBlocks.map((block, i) =>
                  block.type === "list" ? (
                    <ul key={i} className="list-disc pl-5 space-y-1">
                      {block.items.map((item, j) => (
                        <li key={j}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p key={i}>{block.text}</p>
                  )
                )}
              </div>
            )}
          </div>

          <div className="rounded-3xl border-2 border-[#e6e6ed] bg-white p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-black text-[#1e1b4b]">
              <Sparkles className="w-4 h-4 text-[#10b981]" />
              Ví dụ minh họa ({validExamples.length})
            </div>
            {validExamples.length === 0 ? (
              <p className="text-xs italic text-[#94a3b8]">
                Chưa có ví dụ nào — quay lại tab Soạn bài để bổ sung.
              </p>
            ) : (
              <div className="space-y-2">
                {validExamples.map((ex, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-[#d1fae5] bg-[#f0fdf4]/70 p-3.5"
                  >
                    <p className="text-sm font-bold text-[#1e1b4b]">
                      “{ex.sentence}”
                    </p>
                    {ex.note && (
                      <p className="text-xs text-[#047857] mt-1 font-medium">
                        💡 {ex.note}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl border-2 border-[#e6e6ed] bg-white p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-black text-[#1e1b4b]">
              <AlertTriangle className="w-4 h-4 text-[#fb7185]" />
              Lỗi sai thường gặp ({validMistakes.length})
            </div>
            {validMistakes.length === 0 ? (
              <p className="text-xs italic text-[#94a3b8]">
                Chưa có lỗi sai minh họa — quay lại tab Soạn bài để bổ sung.
              </p>
            ) : (
              <div className="space-y-2.5">
                {validMistakes.map((cm, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-[#e6e6ed] bg-[#fafafc] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-start gap-2 text-xs font-semibold text-[#be123c]">
                      <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span className="line-through">{cm.wrong}</span>
                    </div>
                    <div className="flex items-start gap-2 text-xs font-bold text-[#047857]">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{cm.right}</span>
                    </div>
                    {cm.explanation && (
                      <p className="text-xs text-[#475569] pl-6">
                        {cm.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AppModal>
  );
}

export default GrammarLessonEditorModal;
