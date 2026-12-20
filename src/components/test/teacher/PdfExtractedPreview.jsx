import React, { useState } from "react";
import { ChevronDown, ChevronRight, AlertTriangle, Code2, CheckCircle2, FileText } from "lucide-react";

const QUESTION_TYPE_VI = {
  TRUE_FALSE_NOT_GIVEN: "True / False / Not Given",
  YES_NO_NOT_GIVEN: "Yes / No / Not Given",
  MULTIPLE_CHOICE: "Trắc nghiệm (MCQ)",
  SENTENCE_COMPLETION: "Hoàn thành câu",
  SUMMARY_COMPLETION: "Hoàn thành đoạn tóm tắt",
  NOTE_COMPLETION: "Hoàn thành ghi chú",
  TABLE_COMPLETION: "Hoàn thành bảng",
  FLOW_CHART_COMPLETION: "Hoàn thành lưu đồ",
  DIAGRAM_LABELING: "Gắn nhãn sơ đồ",
  MATCHING_HEADING: "Nối tiêu đề",
  MATCHING_INFORMATION: "Nối thông tin",
  MATCHING_FEATURES: "Nối đặc điểm",
  MATCHING_SENTENCE_ENDINGS: "Nối vế câu",
  SHORT_ANSWER: "Trả lời ngắn",
  FILL_BLANK: "Điền từ",
};

function extractDisplayAnswer(question) {
  const meta = question?.metadata || {};
  if (typeof meta.correctAnswer === "string" && meta.correctAnswer.trim()) {
    return meta.correctAnswer.trim();
  }
  if (Array.isArray(meta.correctAnswers) && meta.correctAnswers.length > 0) {
    return meta.correctAnswers.join(" / ");
  }
  if (Array.isArray(meta.acceptedAnswers) && meta.acceptedAnswers.length > 0) {
    return meta.acceptedAnswers.join(" / ");
  }
  if (Array.isArray(meta.correctOptionIndexes) && meta.correctOptionIndexes.length > 0) {
    const opts = Array.isArray(meta.options) ? meta.options : [];
    return meta.correctOptionIndexes
      .map((idx) => {
        const letter = String.fromCharCode(65 + Number(idx));
        const opt = opts[idx];
        const text = typeof opt === "string" ? opt : opt?.text || "";
        return text ? `${letter}. ${text}` : letter;
      })
      .join(", ");
  }
  if (typeof meta.correctOptionIndex === "number") {
    const letter = String.fromCharCode(65 + meta.correctOptionIndex);
    const opt = Array.isArray(meta.options) ? meta.options[meta.correctOptionIndex] : null;
    const text = typeof opt === "string" ? opt : opt?.text || "";
    return text ? `${letter}. ${text}` : letter;
  }
  if (typeof meta.correctHeadingIndex === "number") {
    const headings = Array.isArray(meta.headings) ? meta.headings : [];
    const heading = headings[meta.correctHeadingIndex];
    if (heading) {
      return heading.label ? `${heading.label}. ${heading.text || ""}`.trim() : heading.text || String(meta.correctHeadingIndex + 1);
    }
    return String(meta.correctHeadingIndex + 1);
  }
  if (typeof meta.correctParagraph === "string" && meta.correctParagraph.trim()) {
    return meta.correctParagraph.trim();
  }
  if (typeof meta.correctFeatureLabel === "string" && meta.correctFeatureLabel.trim()) {
    return meta.correctFeatureLabel.trim();
  }
  if (typeof meta.correctEndingLabel === "string" && meta.correctEndingLabel.trim()) {
    return meta.correctEndingLabel.trim();
  }
  if (typeof meta.correctLabel === "string" && meta.correctLabel.trim()) {
    return meta.correctLabel.trim();
  }
  if (typeof meta.correctHeading === "string" && meta.correctHeading.trim()) {
    return meta.correctHeading.trim();
  }
  return "";
}

function updateQuestionAnswer(question, newAnswerStr) {
  const meta = { ...(question?.metadata || {}) };
  const trimmed = newAnswerStr.trim();
  const type = String(question?.questionType || meta.type || "").toUpperCase();

  if (type === "TRUE_FALSE_NOT_GIVEN" || type === "YES_NO_NOT_GIVEN") {
    const norm = trimmed.toUpperCase().replace(/[\s-]+/g, "_");
    meta.correctAnswer = norm === "NG" ? "NOT_GIVEN" : norm;
  } else if (type === "MULTIPLE_CHOICE") {
    const opts = Array.isArray(meta.options) ? meta.options : [];
    const tokens = trimmed
      ? trimmed.split(",").map((s) => s.trim()).filter(Boolean)
      : [];
    const indexes = [];
    for (const tok of tokens) {
      const m = tok.toUpperCase().match(/^([A-Z])(?:\b|[.):])/);
      if (m) {
        const idx = m[1].charCodeAt(0) - 65;
        if (idx >= 0 && (opts.length === 0 || idx < opts.length)) indexes.push(idx);
      }
    }
    meta.correctOptionIndexes = [...new Set(indexes)];
    delete meta.correctAnswer;
  } else if (type === "MATCHING_INFORMATION") {
    meta.correctParagraph = trimmed;
  } else if (type === "MATCHING_FEATURES") {
    meta.correctFeatureLabel = trimmed;
  } else if (type === "MATCHING_SENTENCE_ENDINGS") {
    meta.correctEndingLabel = trimmed;
  } else if (type === "MATCHING_HEADING") {
    const headings = Array.isArray(meta.headings) ? meta.headings : [];
    const upper = trimmed.toUpperCase();
    const byLabel = headings.findIndex((h) => String(h?.label || "").trim().toUpperCase() === upper);
    if (byLabel >= 0) {
      meta.correctHeadingIndex = byLabel;
    } else if (/^\d+$/.test(trimmed)) {
      meta.correctHeadingIndex = Math.max(0, Number(trimmed) - 1);
    } else {
      meta.correctHeading = trimmed;
    }
  } else if (
    Array.isArray(meta.correctAnswers) ||
    Array.isArray(meta.acceptedAnswers) ||
    type.includes("COMPLETION") ||
    type === "SHORT_ANSWER" ||
    type === "FILL_BLANK"
  ) {
    const list = trimmed ? trimmed.split("/").map((s) => s.trim()).filter(Boolean) : [];
    meta.correctAnswers = list;
    delete meta.acceptedAnswers;
    delete meta.correctAnswer;
  } else {
    meta.correctAnswer = trimmed;
  }

  return { ...question, metadata: meta };
}

function countStats(data) {
  if (!data) return { parts: 0, questions: 0, missingAnswers: 0, tasks: 0 };
  if (Array.isArray(data.parts) && data.parts.length > 0) {
    let questions = 0;
    let missingAnswers = 0;
    for (const part of data.parts) {
      for (const group of part.questionGroups || []) {
        for (const q of group.questions || []) {
          questions += 1;
          if (!extractDisplayAnswer(q)) missingAnswers += 1;
        }
      }
    }
    return { parts: data.parts.length, questions, missingAnswers, tasks: 0 };
  }
  if (Array.isArray(data.writingTasks) && data.writingTasks.length > 0) {
    return { parts: 0, questions: 0, missingAnswers: 0, tasks: data.writingTasks.length };
  }
  if (Array.isArray(data.speakingTasks) && data.speakingTasks.length > 0) {
    const questions = data.speakingTasks.reduce(
      (sum, t) => sum + (Array.isArray(t.questions) ? t.questions.length : 0),
      0
    );
    return { parts: data.speakingTasks.length, questions, missingAnswers: 0, tasks: data.speakingTasks.length };
  }
  return { parts: 0, questions: 0, missingAnswers: 0, tasks: 0 };
}

export function PdfExtractedPreview({ data, editable = false, onChange }) {
  const [showRawJson, setShowRawJson] = useState(false);
  const [jsonDraft, setJsonDraft] = useState("");
  const [jsonError, setJsonError] = useState("");
  const [expandedParts, setExpandedParts] = useState({ 0: true });
  const [expandedPassages, setExpandedPassages] = useState({});

  const stats = countStats(data);

  const togglePart = (idx) => {
    setExpandedParts((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const togglePassage = (idx) => {
    setExpandedPassages((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleToggleJson = () => {
    if (!showRawJson) {
      setJsonDraft(JSON.stringify(data, null, 2));
      setJsonError("");
    }
    setShowRawJson((v) => !v);
  };

  const updateTitle = (value) => {
    onChange?.({ ...data, title: value });
  };

  const updateQuestion = (partIdx, groupIdx, qIdx, updater) => {
    const nextParts = (data.parts || []).map((part, pI) => {
      if (pI !== partIdx) return part;
      return {
        ...part,
        questionGroups: (part.questionGroups || []).map((group, gI) => {
          if (gI !== groupIdx) return group;
          return {
            ...group,
            questions: (group.questions || []).map((q, qI) =>
              qI === qIdx ? updater(q) : q
            ),
          };
        }),
      };
    });
    onChange?.({ ...data, parts: nextParts });
  };

  const updateWritingTask = (taskIdx, field, value) => {
    const nextTasks = (data.writingTasks || []).map((t, i) =>
      i === taskIdx ? { ...t, [field]: value } : t
    );
    onChange?.({ ...data, writingTasks: nextTasks });
  };

  const updateSpeakingPrompt = (taskIdx, qIdx, value) => {
    const nextTasks = (data.speakingTasks || []).map((t, i) => {
      if (i !== taskIdx) return t;
      return {
        ...t,
        questions: (t.questions || []).map((q, qi) =>
          qi === qIdx ? { ...q, prompt: value } : q
        ),
      };
    });
    onChange?.({ ...data, speakingTasks: nextTasks });
  };

  if (!data) {
    return (
      <div className="rounded-2xl border-2 border-[#e6e6ed] bg-[#fafafc] p-6 text-center text-sm text-[#64748b]">
        Chưa có dữ liệu trích xuất từ PDF.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top summary bar + JSON technical toggle */}
      <div className="rounded-2xl border-2 border-[#e6e6ed] bg-[#f8fafc] p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6366f1] mb-1">
              Tên đề thi trích xuất
            </div>
            {editable ? (
              <input
                type="text"
                value={data.title || ""}
                onChange={(e) => updateTitle(e.target.value)}
                placeholder="Nhập tên đề thi..."
                className="w-full rounded-xl border-2 border-[#cbd5e1] bg-white px-3 py-2 text-sm font-bold text-[#1e1b4b] outline-none focus:border-[#6366f1]"
              />
            ) : (
              <div className="text-base font-black text-[#1e1b4b] break-words">
                {data.title || "Đề thi IELTS chưa đặt tên"}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleToggleJson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 border-[#e6e6ed] bg-white text-xs font-bold text-[#64748b] hover:border-[#6366f1] hover:text-[#4338ca] transition shrink-0"
          >
            <Code2 className="h-3.5 w-3.5" />
            {showRawJson ? "Xem dạng trực quan" : "Chế độ kỹ thuật (JSON)"}
          </button>
        </div>

        {/* Quick stats chips */}
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          {stats.parts > 0 && (
            <span className="px-2.5 py-1 rounded-xl bg-[#eef2ff] text-[#4338ca]">
              📑 {stats.parts} phần (Part)
            </span>
          )}
          {stats.tasks > 0 && (
            <span className="px-2.5 py-1 rounded-xl bg-[#eef2ff] text-[#4338ca]">
              ✍️ {stats.tasks} nhiệm vụ (Task)
            </span>
          )}
          {stats.questions > 0 && (
            <span className="px-2.5 py-1 rounded-xl bg-[#ecfeff] text-[#0e7490]">
              ❓ {stats.questions} câu hỏi
            </span>
          )}
          {stats.missingAnswers > 0 ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#fef3c7] text-[#b45309] border border-[#fcd34d]">
              <AlertTriangle className="h-3.5 w-3.5" />
              {stats.missingAnswers} câu chưa có đáp án (có thể bổ sung sau trong trình sửa đề)
            </span>
          ) : stats.questions > 0 ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#d1fae5] text-[#047857]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Đủ đáp án cho {stats.questions} câu
            </span>
          ) : null}
        </div>
      </div>

      {/* Technical JSON mode (opt-in only) */}
      {showRawJson ? (
        <div className="space-y-2">
          {editable ? (
            <>
              <textarea
                rows={14}
                value={jsonDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setJsonDraft(raw);
                  try {
                    const parsed = JSON.parse(raw);
                    setJsonError("");
                    onChange?.(parsed);
                  } catch (err) {
                    setJsonError(err.message);
                  }
                }}
                className="w-full rounded-2xl border-2 border-[#cbd5e1] bg-slate-950 text-slate-100 p-3.5 font-mono text-xs outline-none focus:border-[#6366f1]"
              />
              {jsonError && (
                <div className="text-xs font-bold text-rose-600">
                  JSON chưa hợp lệ: {jsonError}
                </div>
              )}
            </>
          ) : (
            <pre className="rounded-2xl border-2 border-[#e6e6ed] bg-slate-950 text-slate-100 p-4 text-xs font-mono max-h-[380px] overflow-auto whitespace-pre-wrap">
              {JSON.stringify(data, null, 2)}
            </pre>
          )}
        </div>
      ) : (
        <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
          {/* READING / LISTENING PARTS */}
          {Array.isArray(data.parts) && data.parts.length > 0 && (
            data.parts.map((part, pIdx) => {
              const isOpen = Boolean(expandedParts[pIdx]);
              const partQuestionCount = (part.questionGroups || []).reduce(
                (acc, g) => acc + (g.questions?.length || 0),
                0
              );
              const isPassageExpanded = Boolean(expandedPassages[pIdx]);
              return (
                <div
                  key={pIdx}
                  className="rounded-2xl border-2 border-[#e6e6ed] bg-white overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => togglePart(pIdx)}
                    className="w-full px-4 py-3 bg-[#f8fafc] hover:bg-[#eef2ff]/60 flex items-center justify-between gap-2 text-left transition"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 text-[#6366f1] shrink-0" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-[#64748b] shrink-0" />
                      )}
                      <span className="font-black text-sm text-[#1e1b4b] truncate">
                        {part.namePart || `Part ${pIdx + 1}`}
                      </span>
                      {part.passage?.title && (
                        <span className="text-xs font-semibold text-[#64748b] truncate">
                          · {part.passage.title}
                        </span>
                      )}
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#e6e6ed] text-[11px] font-extrabold text-[#4338ca] shrink-0">
                      {partQuestionCount} câu
                    </span>
                  </button>

                  {isOpen && (
                    <div className="p-4 space-y-4">
                      {/* Passage block */}
                      {part.passage?.content && (
                        <div className="rounded-2xl border border-[#e0e7ff] bg-[#eef2ff]/40 p-3.5">
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#4338ca]">
                              <FileText className="h-3.5 w-3.5" />
                              Đoạn văn: {part.passage.title || `Passage ${pIdx + 1}`}
                            </span>
                            <button
                              type="button"
                              onClick={() => togglePassage(pIdx)}
                              className="text-xs font-bold text-[#6366f1] hover:underline"
                            >
                              {isPassageExpanded ? "Thu gọn" : "Xem toàn bộ đoạn văn"}
                            </button>
                          </div>
                          <p
                            className={`text-xs text-[#334155] leading-relaxed whitespace-pre-line ${
                              isPassageExpanded ? "" : "line-clamp-4"
                            }`}
                          >
                            {part.passage.content}
                          </p>
                        </div>
                      )}

                      {/* Question Groups */}
                      {(part.questionGroups || []).map((group, gIdx) => (
                        <div key={gIdx} className="space-y-2.5">
                          <div className="flex flex-wrap items-center gap-2 border-b border-[#f1f5f9] pb-1.5">
                            <span className="text-xs font-black text-[#1e1b4b]">
                              {group.title || `Nhóm câu hỏi ${gIdx + 1}`}
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-[#f1f5f9] text-[#475569] text-[10px] font-extrabold">
                              {QUESTION_TYPE_VI[group.questionType] || group.questionType || "Câu hỏi"}
                            </span>
                          </div>
                          {group.instructions && (
                            <p className="text-xs italic text-[#64748b]">{group.instructions}</p>
                          )}

                          <div className="space-y-2">
                            {(group.questions || []).map((q, qIdx) => {
                              const displayAns = extractDisplayAnswer(q);
                              const options = Array.isArray(q.metadata?.options) ? q.metadata.options : [];
                              return (
                                <div
                                  key={qIdx}
                                  className="rounded-xl border border-[#e6e6ed] bg-[#fafafc] p-3 space-y-2"
                                >
                                  <div className="flex items-start gap-2">
                                    <span className="px-2 py-0.5 rounded-lg bg-[#6366f1] text-white text-[11px] font-black shrink-0">
                                      Câu {q.questionNumber ?? qIdx + 1}
                                    </span>
                                    {editable ? (
                                      <input
                                        type="text"
                                        value={q.content || ""}
                                        onChange={(e) =>
                                          updateQuestion(pIdx, gIdx, qIdx, (prev) => ({
                                            ...prev,
                                            content: e.target.value,
                                          }))
                                        }
                                        className="flex-1 min-w-0 rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1 text-xs font-medium text-[#1e1b4b] outline-none focus:border-[#6366f1]"
                                      />
                                    ) : (
                                      <p className="text-xs font-semibold text-[#1e1b4b] leading-relaxed flex-1">
                                        {q.content || "(Chưa có nội dung câu hỏi)"}
                                      </p>
                                    )}
                                  </div>

                                  {options.length > 0 && (
                                    <div className="pl-12 grid sm:grid-cols-2 gap-1 text-[11px] text-[#475569]">
                                      {options.map((opt, oIdx) => {
                                        const text = typeof opt === "string" ? opt : opt?.text || "";
                                        const letter = String.fromCharCode(65 + oIdx);
                                        return (
                                          <div key={oIdx} className="truncate">
                                            <strong className="text-[#1e1b4b]">{letter}.</strong> {text}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}

                                  <div className="pl-12 flex items-center gap-2 flex-wrap">
                                    <span className="text-[11px] font-bold text-[#64748b]">Đáp án:</span>
                                    {editable ? (
                                      <input
                                        type="text"
                                        value={displayAns}
                                        onChange={(e) =>
                                          updateQuestion(pIdx, gIdx, qIdx, (prev) =>
                                            updateQuestionAnswer(prev, e.target.value)
                                          )
                                        }
                                        placeholder="Nhập đáp án đúng..."
                                        className="flex-1 min-w-[140px] max-w-xs rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1 text-xs font-bold text-[#047857] outline-none focus:border-[#10b981]"
                                      />
                                    ) : displayAns ? (
                                      <span className="px-2 py-0.5 rounded-lg bg-[#d1fae5] text-[#047857] text-xs font-extrabold">
                                        ✓ {displayAns}
                                      </span>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-lg bg-[#fef3c7] text-[#b45309] text-xs font-bold">
                                        Chưa nhận diện được — bổ sung sau
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}

          {/* WRITING TASKS */}
          {Array.isArray(data.writingTasks) && data.writingTasks.length > 0 && (
            data.writingTasks.map((task, idx) => (
              <div
                key={idx}
                className="rounded-2xl border-2 border-[#e6e6ed] bg-white p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#eef2ff] text-[#4338ca] text-xs font-black uppercase">
                    {task.taskType || `Task ${idx + 1}`}
                  </span>
                  <span className="text-xs font-bold text-[#64748b]">
                    ⏱ {Math.round((task.timeLimit || (task.taskType === "TASK1" ? 1200 : 2400)) / 60)} phút
                  </span>
                </div>
                {editable ? (
                  <>
                    <input
                      type="text"
                      value={task.title || ""}
                      onChange={(e) => updateWritingTask(idx, "title", e.target.value)}
                      placeholder="Tiêu đề Task..."
                      className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3 py-1.5 text-sm font-bold text-[#1e1b4b]"
                    />
                    <textarea
                      rows={4}
                      value={task.instructions || ""}
                      onChange={(e) => updateWritingTask(idx, "instructions", e.target.value)}
                      placeholder="Đề bài Writing..."
                      className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3 py-2 text-xs text-[#334155]"
                    />
                  </>
                ) : (
                  <>
                    <div className="font-extrabold text-sm text-[#1e1b4b]">
                      {task.title || `Writing ${task.taskType || idx + 1}`}
                    </div>
                    <p className="text-xs text-[#475569] leading-relaxed whitespace-pre-line">
                      {task.instructions || "(Chưa có đề bài)"}
                    </p>
                  </>
                )}
              </div>
            ))
          )}

          {/* SPEAKING TASKS */}
          {Array.isArray(data.speakingTasks) && data.speakingTasks.length > 0 && (
            data.speakingTasks.map((task, idx) => (
              <div
                key={idx}
                className="rounded-2xl border-2 border-[#e6e6ed] bg-white p-4 space-y-2.5"
              >
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#fdf2f8] text-[#be185d] text-xs font-black uppercase">
                    {task.part || `Part ${idx + 1}`}
                  </span>
                  <span className="font-extrabold text-sm text-[#1e1b4b]">
                    {task.title || `Speaking ${task.part || idx + 1}`}
                  </span>
                </div>
                <div className="space-y-2">
                  {(task.questions || []).map((q, qIdx) => (
                    <div key={qIdx} className="rounded-xl bg-[#fafafc] border border-[#e6e6ed] p-2.5">
                      {q.topic && (
                        <div className="text-[10px] font-extrabold uppercase text-[#6366f1] mb-1">
                          {q.topic}
                        </div>
                      )}
                      {editable ? (
                        <textarea
                          rows={2}
                          value={q.prompt || ""}
                          onChange={(e) => updateSpeakingPrompt(idx, qIdx, e.target.value)}
                          className="w-full rounded-lg border border-[#cbd5e1] bg-white px-2.5 py-1.5 text-xs text-[#1e1b4b]"
                        />
                      ) : (
                        <p className="text-xs text-[#334155] whitespace-pre-line">{q.prompt}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default PdfExtractedPreview;
