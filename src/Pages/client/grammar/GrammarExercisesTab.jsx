import React, { useCallback, useEffect, useRef, useState } from "react";
import { message } from "antd";
import { Pencil, Plus, Save, Trash2, X } from "lucide-react";
import {
  createGrammarExerciseAPI,
  deleteGrammarExerciseAPI,
  getGrammarExercisesTeacherAPI,
  updateGrammarExerciseAPI,
} from "@/services/apiGrammar";

const TYPE_OPTIONS = [
  { value: "multiple_choice", label: "Trắc nghiệm (4 đáp án)", badge: "bg-[#eef2ff] text-[#4338ca]" },
  { value: "cloze", label: "Điền chỗ trống (___)", badge: "bg-[#ecfeff] text-[#0e7490]" },
  { value: "error_correction", label: "Sửa lỗi sai", badge: "bg-[#fff1f2] text-[#be123c]" },
  { value: "transformation", label: "Viết lại câu", badge: "bg-[#fffbeb] text-[#b45309]" },
];

function emptyFormForType(type) {
  switch (type) {
    case "cloze":
      return {
        type: "cloze",
        sentence: "",
        answer: "",
        acceptedAnswersText: "",
        hint: "",
        explanation: "",
      };
    case "error_correction":
      return {
        type: "error_correction",
        wrong: "",
        correct: "",
        acceptedAnswersText: "",
        hint: "",
        explanation: "",
      };
    case "transformation":
      return {
        type: "transformation",
        prompt: "",
        instruction: "",
        correct: "",
        acceptedAnswersText: "",
        explanation: "",
      };
    default:
      return {
        type: "multiple_choice",
        question: "",
        options: ["", "", "", ""],
        correct: 0,
        explanation: "",
      };
  }
}

function exerciseToForm(ex) {
  const c = ex?.content || {};
  const extras = Array.isArray(c.acceptedAnswers)
    ? c.acceptedAnswers
        .filter((x) => x !== c.answer && x !== c.correct)
        .join(" | ")
    : "";
  if (ex.type === "cloze") {
    return {
      type: "cloze",
      sentence: c.sentence || "",
      answer: c.answer || "",
      acceptedAnswersText: extras,
      hint: c.hint || "",
      explanation: c.explanation || "",
    };
  }
  if (ex.type === "error_correction") {
    return {
      type: "error_correction",
      wrong: c.wrong || "",
      correct: c.correct || "",
      acceptedAnswersText: extras,
      hint: c.hint || "",
      explanation: c.explanation || "",
    };
  }
  if (ex.type === "transformation") {
    return {
      type: "transformation",
      prompt: c.prompt || "",
      instruction: c.instruction || "",
      correct: c.correct || "",
      acceptedAnswersText: extras,
      explanation: c.explanation || "",
    };
  }
  const opts = Array.isArray(c.options) ? [...c.options] : ["", "", "", ""];
  while (opts.length < 4) opts.push("");
  return {
    type: "multiple_choice",
    question: c.question || "",
    options: opts.slice(0, 4),
    correct: Number.isInteger(Number(c.correct)) ? Number(c.correct) : 0,
    explanation: c.explanation || "",
  };
}

function formToPayload(form) {
  const splitAccepted = (primary, raw) => {
    const list = String(raw || "")
      .split("|")
      .map((s) => s.trim())
      .filter(Boolean);
    return Array.from(new Set([primary.trim(), ...list].filter(Boolean)));
  };

  if (form.type === "multiple_choice") {
    const options = form.options.map((o) => o.trim()).filter(Boolean);
    return {
      type: "multiple_choice",
      content: {
        question: form.question.trim(),
        options,
        correct: Math.min(Number(form.correct) || 0, Math.max(0, options.length - 1)),
        ...(form.explanation.trim() ? { explanation: form.explanation.trim() } : {}),
      },
    };
  }
  if (form.type === "cloze") {
    return {
      type: "cloze",
      content: {
        sentence: form.sentence.trim(),
        answer: form.answer.trim(),
        acceptedAnswers: splitAccepted(form.answer, form.acceptedAnswersText),
        ...(form.hint.trim() ? { hint: form.hint.trim() } : {}),
        ...(form.explanation.trim() ? { explanation: form.explanation.trim() } : {}),
      },
    };
  }
  if (form.type === "error_correction") {
    return {
      type: "error_correction",
      content: {
        wrong: form.wrong.trim(),
        correct: form.correct.trim(),
        acceptedAnswers: splitAccepted(form.correct, form.acceptedAnswersText),
        ...(form.hint.trim() ? { hint: form.hint.trim() } : {}),
        ...(form.explanation.trim() ? { explanation: form.explanation.trim() } : {}),
      },
    };
  }
  return {
    type: "transformation",
    content: {
      prompt: form.prompt.trim(),
      instruction: form.instruction.trim(),
      correct: form.correct.trim(),
      acceptedAnswers: splitAccepted(form.correct, form.acceptedAnswersText),
      ...(form.explanation.trim() ? { explanation: form.explanation.trim() } : {}),
    },
  };
}

export function GrammarExercisesTab({ idGrammar, onCountChange }) {
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null); // null = list only, "new" = create, uuid = edit
  const [form, setForm] = useState(() => emptyFormForType("multiple_choice"));
  const onCountChangeRef = useRef(onCountChange);
  const requestSeqRef = useRef(0);

  useEffect(() => {
    onCountChangeRef.current = onCountChange;
  }, [onCountChange]);

  const loadExercises = useCallback(async () => {
    if (!idGrammar) return;
    const seq = ++requestSeqRef.current;
    try {
      setLoading(true);
      const res = await getGrammarExercisesTeacherAPI(idGrammar);
      if (seq !== requestSeqRef.current) return;
      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.data?.data)
          ? res.data.data
          : [];
      setExercises(list);
      onCountChangeRef.current?.(list.length);
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      message.error(
        err?.response?.data?.message || "Không thể tải danh sách bài tập"
      );
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, [idGrammar]);

  useEffect(() => {
    if (idGrammar) loadExercises();
  }, [idGrammar, loadExercises]);

  const handleSave = async () => {
    if (!idGrammar) return;
    const payload = formToPayload(form);
    try {
      setSaving(true);
      if (editingId === "new") {
        await createGrammarExerciseAPI(idGrammar, payload);
        message.success("Đã thêm bài tập mới!");
      } else {
        await updateGrammarExerciseAPI(editingId, payload);
        message.success("Đã cập nhật bài tập!");
      }
      setEditingId(null);
      await loadExercises();
    } catch (err) {
      message.error(
        err?.response?.data?.message || "Dữ liệu bài tập chưa hợp lệ, vui lòng kiểm tra lại."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (idExercise) => {
    try {
      setSaving(true);
      await deleteGrammarExerciseAPI(idExercise);
      message.success("Đã xóa bài tập");
      await loadExercises();
    } catch {
      message.error("Không thể xóa bài tập");
    } finally {
      setSaving(false);
    }
  };

  if (!idGrammar) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-[#c7d2fe] bg-[#eef2ff]/40 p-6 text-center space-y-2">
        <div className="text-3xl">📝</div>
        <p className="text-sm font-black text-[#1e1b4b]">
          Lưu bài học trước khi thêm bài tập luyện tập
        </p>
        <p className="text-xs text-[#64748b]">
          Sau khi bấm <strong>“Tạo bài học”</strong>, mở lại bài vừa tạo để thêm các câu Trắc nghiệm, Điền chỗ trống, Sửa lỗi sai và Viết lại câu.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-[#1e1b4b]">
            Danh sách bài tập luyện tập ({exercises.length} câu)
          </h3>
          <p className="text-xs text-[#64748b]">
            Hỗ trợ đủ 4 dạng chuẩn SM-2 — học viên làm ngay trên trang luyện tập và nhận giải thích tức thì
          </p>
        </div>
        {!editingId && (
          <button
            type="button"
            onClick={() => {
              setForm(emptyFormForType("multiple_choice"));
              setEditingId("new");
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6366f1] text-white text-xs font-extrabold shadow-[0_3px_0_#4338ca] hover:brightness-110 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Thêm bài tập mới
          </button>
        )}
      </div>

      {/* Editor Form */}
      {editingId && (
        <div className="rounded-2xl border-2 border-[#6366f1] bg-[#f8faff] p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-[#4338ca]">
              {editingId === "new" ? "➕ Tạo câu bài tập mới" : "✏️ Chỉnh sửa câu bài tập"}
            </span>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="text-xs font-bold text-[#64748b] hover:text-[#1e1b4b] inline-flex items-center gap-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Đóng
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {TYPE_OPTIONS.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setForm(emptyFormForType(t.value))}
                className={`px-2.5 py-2 rounded-xl border-2 text-[11px] font-extrabold transition cursor-pointer ${
                  form.type === t.value
                    ? "border-[#6366f1] bg-[#eef2ff] text-[#4338ca]"
                    : "border-[#e6e6ed] bg-white text-[#64748b] hover:border-[#c7d2fe]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {form.type === "multiple_choice" && (
            <div className="space-y-2.5">
              <input
                type="text"
                value={form.question}
                onChange={(e) => setForm({ ...form, question: e.target.value })}
                placeholder="Câu hỏi trắc nghiệm (VD: Chọn câu điều kiện loại 2 đúng ngữ pháp:)"
                className="w-full rounded-xl border-2 border-[#e6e6ed] bg-white px-3 py-2 text-xs font-bold text-[#1e1b4b] outline-none focus:border-[#6366f1]"
              />
              <div className="space-y-2">
                {form.options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="mc-correct"
                      checked={form.correct === idx}
                      onChange={() => setForm({ ...form, correct: idx })}
                      className="w-4 h-4 accent-[#10b981]"
                      title="Chọn làm đáp án đúng"
                    />
                    <span className="text-xs font-black text-[#475569] w-5">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          options: form.options.map((o, i) =>
                            i === idx ? e.target.value : o
                          ),
                        })
                      }
                      placeholder={`Lựa chọn ${String.fromCharCode(65 + idx)}`}
                      className="flex-1 rounded-xl border border-[#cbd5e1] bg-white px-3 py-1.5 text-xs text-[#1e1b4b] outline-none focus:border-[#6366f1]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {form.type === "cloze" && (
            <div className="space-y-2.5">
              <input
                type="text"
                value={form.sentence}
                onChange={(e) => setForm({ ...form, sentence: e.target.value })}
                placeholder="Câu có đúng 1 chỗ trống '___' và từ gợi ý (VD: If it ___ (rain) tomorrow, I will stay home.)"
                className="w-full rounded-xl border-2 border-[#e6e6ed] bg-white px-3 py-2 text-xs font-bold text-[#1e1b4b] outline-none focus:border-[#6366f1]"
              />
              <div className="grid sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={form.answer}
                  onChange={(e) => setForm({ ...form, answer: e.target.value })}
                  placeholder="Đáp án chính (VD: rains)"
                  className="rounded-xl border border-[#a7f3d0] bg-white px-3 py-2 text-xs font-bold text-[#047857] outline-none focus:border-[#10b981]"
                />
                <input
                  type="text"
                  value={form.acceptedAnswersText}
                  onChange={(e) =>
                    setForm({ ...form, acceptedAnswersText: e.target.value })
                  }
                  placeholder="Đáp án chấp nhận thêm, ngăn cách bằng | (tuỳ chọn)"
                  className="rounded-xl border border-[#cbd5e1] bg-white px-3 py-2 text-xs text-[#1e1b4b] outline-none focus:border-[#6366f1]"
                />
              </div>
              <input
                type="text"
                value={form.hint}
                onChange={(e) => setForm({ ...form, hint: e.target.value })}
                placeholder="Gợi ý trước khi nộp bài (tuỳ chọn)"
                className="w-full rounded-xl border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs text-[#475569] outline-none focus:border-[#6366f1]"
              />
            </div>
          )}

          {form.type === "error_correction" && (
            <div className="space-y-2.5">
              <input
                type="text"
                value={form.wrong}
                onChange={(e) => setForm({ ...form, wrong: e.target.value })}
                placeholder="❌ Câu chứa lỗi sai ngữ pháp"
                className="w-full rounded-xl border border-[#fecdd3] bg-white px-3 py-2 text-xs font-semibold text-[#1e1b4b] outline-none focus:border-[#e11d48]"
              />
              <input
                type="text"
                value={form.correct}
                onChange={(e) => setForm({ ...form, correct: e.target.value })}
                placeholder="✅ Toàn bộ câu đã sửa đúng"
                className="w-full rounded-xl border border-[#a7f3d0] bg-white px-3 py-2 text-xs font-bold text-[#047857] outline-none focus:border-[#10b981]"
              />
              <div className="grid sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={form.acceptedAnswersText}
                  onChange={(e) =>
                    setForm({ ...form, acceptedAnswersText: e.target.value })
                  }
                  placeholder="Cách sửa đúng khác, ngăn cách bằng | (tuỳ chọn)"
                  className="rounded-xl border border-[#cbd5e1] bg-white px-3 py-1.5 text-xs text-[#1e1b4b] outline-none focus:border-[#6366f1]"
                />
                <input
                  type="text"
                  value={form.hint}
                  onChange={(e) => setForm({ ...form, hint: e.target.value })}
                  placeholder="Gợi ý vị trí lỗi (tuỳ chọn)"
                  className="rounded-xl border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs text-[#475569] outline-none focus:border-[#6366f1]"
                />
              </div>
            </div>
          )}

          {form.type === "transformation" && (
            <div className="space-y-2.5">
              <input
                type="text"
                value={form.prompt}
                onChange={(e) => setForm({ ...form, prompt: e.target.value })}
                placeholder="Câu gốc cần viết lại"
                className="w-full rounded-xl border-2 border-[#e6e6ed] bg-white px-3 py-2 text-xs font-bold text-[#1e1b4b] outline-none focus:border-[#6366f1]"
              />
              <input
                type="text"
                value={form.instruction}
                onChange={(e) =>
                  setForm({ ...form, instruction: e.target.value })
                }
                placeholder='Yêu cầu viết lại rõ ràng (VD: Bắt đầu bằng "Unless" giữ nguyên nghĩa)'
                className="w-full rounded-xl border border-[#fde68a] bg-[#fffbeb]/40 px-3 py-2 text-xs font-semibold text-[#92400e] outline-none focus:border-[#f59e0b]"
              />
              <input
                type="text"
                value={form.correct}
                onChange={(e) => setForm({ ...form, correct: e.target.value })}
                placeholder="✅ Câu đáp án chuẩn"
                className="w-full rounded-xl border border-[#a7f3d0] bg-white px-3 py-2 text-xs font-bold text-[#047857] outline-none focus:border-[#10b981]"
              />
              <input
                type="text"
                value={form.acceptedAnswersText}
                onChange={(e) =>
                  setForm({ ...form, acceptedAnswersText: e.target.value })
                }
                placeholder="Biến thể đúng khác, ngăn cách bằng | (tuỳ chọn)"
                className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3 py-1.5 text-xs text-[#1e1b4b] outline-none focus:border-[#6366f1]"
              />
            </div>
          )}

          <input
            type="text"
            value={form.explanation}
            onChange={(e) => setForm({ ...form, explanation: e.target.value })}
            placeholder="💡 Giải thích tiếng Việt hiển thị cho học viên sau khi kiểm tra đáp án..."
            className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3 py-2 text-xs text-[#334155] outline-none focus:border-[#6366f1]"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingId(null)}
              disabled={saving}
              className="px-3.5 py-2 rounded-xl bg-white border border-[#cbd5e1] text-xs font-bold text-[#64748b] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#10b981] text-white text-xs font-extrabold shadow-[0_2px_0_#047857] hover:brightness-105 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? "Đang lưu..." : "Lưu bài tập"}
            </button>
          </div>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="py-8 text-center text-xs font-bold text-[#64748b]">
          Đang tải danh sách bài tập...
        </div>
      ) : exercises.length === 0 ? (
        <div className="rounded-2xl border-2 border-[#e6e6ed] bg-[#fafafc] p-6 text-center text-xs font-semibold text-[#64748b]">
          Chưa có bài tập nào cho chủ điểm này. Bấm “Thêm bài tập mới” để tạo câu hỏi đầu tiên.
        </div>
      ) : (
        <div className="space-y-2.5">
          {exercises.map((ex, idx) => {
            const meta = TYPE_OPTIONS.find((t) => t.value === ex.type) || TYPE_OPTIONS[0];
            const c = ex.content || {};
            const headline =
              ex.type === "multiple_choice"
                ? c.question
                : ex.type === "cloze"
                  ? c.sentence
                  : ex.type === "error_correction"
                    ? c.wrong
                    : c.prompt;
            const answerText =
              ex.type === "multiple_choice"
                ? Array.isArray(c.options)
                  ? `${String.fromCharCode(65 + Number(c.correct || 0))}. ${c.options[Number(c.correct || 0)] || ""}`
                  : ""
                : ex.type === "cloze"
                  ? c.answer
                  : c.correct;
            return (
              <div
                key={ex.id}
                className="rounded-2xl border-2 border-[#e6e6ed] bg-white p-3.5 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-black text-[#475569]">
                      Câu {idx + 1}
                    </span>
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold ${meta.badge}`}>
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-[#1e1b4b] leading-relaxed">
                    {headline}
                  </p>
                  {answerText && (
                    <p className="text-[11px] font-bold text-[#047857]">
                      ✓ Đáp án: {answerText}
                    </p>
                  )}
                  {c.explanation && (
                    <p className="text-[11px] text-[#64748b]">💡 {c.explanation}</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setForm(exerciseToForm(ex));
                      setEditingId(ex.id);
                    }}
                    className="w-8 h-8 rounded-xl bg-[#eef2ff] text-[#4338ca] flex items-center justify-center hover:bg-[#e0e7ff] cursor-pointer"
                    title="Sửa bài tập"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleDelete(ex.id)}
                    className="w-8 h-8 rounded-xl bg-[#fff1f2] text-[#e11d48] flex items-center justify-center hover:bg-[#ffe4e6] cursor-pointer disabled:opacity-50"
                    title="Xóa bài tập"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default GrammarExercisesTab;
