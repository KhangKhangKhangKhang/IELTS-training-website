import React, { useState } from "react";
import { Modal } from "antd";
import { SKILL_META, StackedButton } from "./editorUI";
import TestInfoEditor from "@/components/test/teacher/TestInfoEditor";
import { formatLevel } from "@/utils/humanLabels";

const APPROVAL_BADGE = {
  DRAFT: {
    label: "Bản nháp · Chưa gửi duyệt",
    cls: "bg-slate-100 text-slate-700 border border-slate-200",
  },
  PENDING_APPROVAL: {
    label: "Đang chờ Admin khác duyệt",
    cls: "bg-amber-100 text-amber-800 border border-amber-200",
  },
  APPROVED: {
    label: "Đã duyệt · Đang công khai",
    cls: "bg-emerald-100 text-emerald-800 border border-emerald-200",
  },
  REJECTED: {
    label: "Bị từ chối · Cần chỉnh sửa",
    cls: "bg-rose-100 text-rose-700 border border-rose-200",
  },
};

export function EditorHeader({
  skill,
  tab,
  onTabChange,
  exam,
  onPreview,
  onImportPdf,
  onPublish,
  onExamUpdate,
  busy = false,
}) {
  const meta = SKILL_META[skill];
  const [settingsOpen, setSettingsOpen] = useState(false);
  const hasContentTab = skill === "READING";
  const contentLabel =
    skill === "READING"
      ? "Passage"
      : skill === "LISTENING"
      ? "Audio & Script"
      : skill === "WRITING"
      ? "Prompt"
      : "Topics & Questions";
  const questionsLabel =
    skill === "WRITING" || skill === "SPEAKING" ? null : "Câu hỏi";

  const tabs = [
    ...(hasContentTab
      ? [{ id: "content", label: contentLabel, count: null }]
      : []),
    ...(questionsLabel
      ? [{ id: "questions", label: questionsLabel, count: null }]
      : [{ id: "questions", label: contentLabel, count: null }]),
  ];

  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b-2 border-[#e6e6ed]">
      <div className="px-4 sm:px-6 py-3 flex items-center gap-4 flex-wrap">
        <button
          onClick={() => window.history.back()}
          className="w-9 h-9 rounded-xl bg-white border-2 border-[#e6e6ed] shadow-[0_2px_0_#e6e6ed] hover:border-[#6366f1] flex items-center justify-center text-sm font-bold text-[#64748b]"
        >
          ←
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#64748b] font-bold">Test Manager</span>
            <span className="text-[#94a3b8]">/</span>
            <span className="font-extrabold text-[#1e1b4b] truncate">
              {exam?.title || "Test"}
            </span>
            <span className="text-[#94a3b8]">/</span>
            <span className={`font-extrabold px-1.5 rounded ${meta.tone}`}>
              {meta.label}
            </span>
          </div>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <h1 className="text-lg font-black text-[#1e1b4b] truncate">
              {exam?.title || "Untitled test"}
            </h1>
            {(() => {
              const st = APPROVAL_BADGE[exam?.approvalStatus || "DRAFT"] || APPROVAL_BADGE.DRAFT;
              return (
                <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${st.cls}`}>
                  {st.label}
                </span>
              );
            })()}
          </div>
          {exam?.approvalStatus === "REJECTED" && exam?.rejectionReason && (
            <div className="mt-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-1.5">
              Lý do từ chối: {exam.rejectionReason}
            </div>
          )}
          {exam?.approvalStatus === "APPROVED" && (
            <div className="mt-1 text-[11px] font-semibold text-amber-700">
              Lưu ý: chỉnh sửa nội dung đề đã công khai sẽ chuyển đề về Bản nháp để Admin khác duyệt lại.
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex items-center gap-3 px-4 py-2 rounded-2xl border-2 border-[#e2e8f0] bg-[#f8fafc] shadow-[0_2px_0_#cbd5e1] text-left hover:border-[#6366f1] active:translate-y-[2px] transition-all"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-[#10b981]" />
            <span>
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#64748b]">Settings</span>
              <span className="block text-xs font-black text-[#1e1b4b]">
                {formatLevel(exam?.level || "Mid")} · {exam?.duration || 0} phút · {exam?.numberQuestion || 0} câu
              </span>
            </span>
          </button>
          <StackedButton tone="ghost" onClick={onPreview}>
            Preview
          </StackedButton>
          <StackedButton tone="cyan" onClick={onImportPdf} disabled={busy}>
            Import PDF
          </StackedButton>
          <StackedButton tone="indigo" onClick={onPublish} disabled={busy}>
            {exam?.approvalStatus === "PENDING_APPROVAL"
              ? "Đang chờ duyệt"
              : exam?.approvalStatus === "APPROVED"
              ? "Về kho đề"
              : "Gửi Admin duyệt"}
          </StackedButton>
        </div>
      </div>

      <div className="px-4 sm:px-6 flex items-center gap-1 border-t border-[#e6e6ed] overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => onTabChange(t.id)}
            className={`px-4 py-3 text-sm font-extrabold border-b-2 transition-all flex items-center gap-2 whitespace-nowrap ${
              tab === t.id
                ? "border-[#6366f1] text-[#4338ca]"
                : "border-transparent text-[#64748b] hover:text-[#1e1b4b]"
            }`}
          >
            {t.label}
            {t.count && (
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                  tab === t.id
                    ? "bg-[#eef2ff] text-[#4338ca]"
                    : "bg-[#f1f1f6] text-[#64748b]"
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      <Modal
        open={settingsOpen}
        onCancel={() => setSettingsOpen(false)}
        footer={null}
        width={920}
        centered
        destroyOnHidden
        closable={false}
        className="[&_.ant-modal-content]:!bg-transparent [&_.ant-modal-content]:!shadow-none [&_.ant-modal-content]:!border-0 [&_.ant-modal-content]:!p-0 [&_.ant-modal-body]:!p-0"
      >
        <TestInfoEditor exam={exam} onUpdate={onExamUpdate} defaultEditing onClose={() => setSettingsOpen(false)} />
      </Modal>
    </header>
  );
}
