import { useMemo, useState } from "react";
import { FileText, Eye } from "lucide-react";
import { Modal } from "antd";

const DIFFICULTY_STYLES = {
  1: "bg-[#dcfce7] text-[#166534]",
  2: "bg-[#fef3c7] text-[#92400e]",
  3: "bg-[#fee2e2] text-[#b91c1c]",
};
const DIFFICULTY_LABEL = { 1: "Dễ", 2: "Vừa", 3: "Khó" };

/**
 * Launcher card shown when the student opens the cloze tab.
 * Renders a filterable list of passages. Picking one calls `onStart(passage)`
 * which mounts <ClozeAttemptPanel> upstream.
 *
 * Props:
 *   - passages: array of ClozePassage (already filtered to isActive=true).
 *   - loading: boolean — shows skeleton.
 *   - onStart(passage): start a new attempt.
 *   - bank: string[] — word bank preview count (chip count to display in card).
 */
const ClozeLauncher = ({ passages = [], loading = false, onStart }) => {
  const [filter, setFilter] = useState("all");
  const [preview, setPreview] = useState(null);

  const visible = useMemo(
    () =>
      passages.filter(
        (p) => filter === "all" || String(p.difficulty ?? 1) === filter,
      ),
    [passages, filter],
  );

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
            Cloze · Practice in passage
          </span>
          <h3 className="font-heading text-2xl font-black tracking-tight text-[#1e1b4b]">
            Luyện trong đoạn văn
          </h3>
          <p className="text-sm text-[#64748b]">
            Chọn passage, điền từ vào chỗ trống bằng cách chạm vào các từ bên dưới.
          </p>
        </div>
        <div
          className="flex gap-1 rounded-2xl border border-slate-200/50 bg-slate-100 p-1 shadow-inner h-10"
          role="group"
          aria-label="Lọc theo độ khó"
        >
          {[
            { value: "all", label: "Tất cả" },
            { value: "1", label: "Dễ" },
            { value: "2", label: "Vừa" },
            { value: "3", label: "Khó" },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilter(opt.value)}
              className={`flex-1 rounded-xl px-4 text-xs font-bold transition-all duration-200 whitespace-nowrap ${
                filter === opt.value
                  ? "bg-white text-[#6366f1] shadow-sm ring-1 ring-black/5"
                  : "text-slate-500 hover:text-slate-700 hover:bg-white/50"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </header>

      {loading ? (
        <div className="rounded-3xl border-2 border-[#e6e6ed] bg-white p-10 text-center text-sm text-[#64748b]">
          Đang tải danh sách passage…
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-[#e6e6ed] bg-white p-10 text-center">
          <span className="mb-3 block text-5xl" role="img" aria-label="empty">
            📭
          </span>
          <h3 className="font-heading text-xl font-extrabold text-[#1e1b4b]">
            {filter === "all"
              ? "Chưa có passage nào"
              : "Không có passage khớp bộ lọc"}
          </h3>
          <p className="mt-1 text-sm text-[#64748b]">
            {filter === "all"
              ? "Admin chưa tạo cloze passage cho chủ đề này."
              : "Thử chọn mức độ khác."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {visible.map((p) => (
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
                <div className="flex h-32 w-full items-center justify-center bg-gradient-to-br from-[#6366f1]/20 to-[#a855f7]/20 text-5xl">
                  <span role="img" aria-label="no image">
                    📖
                  </span>
                </div>
              )}
              <div className="p-5">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      DIFFICULTY_STYLES[p.difficulty ?? 1] ?? DIFFICULTY_STYLES[1]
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
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStart?.(p)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#6366f1] px-4 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#4338ca] transition-all hover:bg-[#5558dc] active:translate-y-[2px] active:shadow-none"
                  >
                    Bắt đầu →
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreview(p)}
                    className="inline-flex items-center gap-1 rounded-2xl border-2 border-[#e6e6ed] bg-white px-3 py-2 text-xs font-extrabold text-[#64748b] transition hover:border-[#6366f1] hover:text-[#1e1b4b]"
                    aria-label={`Xem trước ${p.title}`}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Xem
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={!!preview}
        onCancel={() => setPreview(null)}
        footer={null}
        width={720}
        title={
          <span className="font-heading text-lg font-extrabold tracking-tight">
            {preview?.title}
          </span>
        }
      >
        {preview && (
          <div className="space-y-4">
            {preview.imageUrl && (
              <div className="relative overflow-hidden rounded-2xl border-2 border-[#e6e6ed]">
                <img
                  src={preview.imageUrl}
                  alt={preview.title}
                  className="h-56 w-full object-cover"
                />
                <span className="absolute bottom-3 left-3 rounded-full bg-slate-900/75 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                  📷 Ngữ cảnh bài đọc
                </span>
              </div>
            )}
            <div className="whitespace-pre-wrap rounded-2xl border-2 border-[#e6e6ed] bg-[#fafafc] p-5 text-[15px] leading-9 text-[#334155] font-body shadow-inner">
              {(preview.passageText ?? "")
                .split(/(\{\{\s*\d+\s*\}\})/g)
                .map((part, i) => {
                  const match = part.match(/^\{\{\s*(\d+)\s*\}\}$/);
                  if (match) {
                    const pos = match[1];
                    return (
                      <span
                        key={i}
                        className="mx-1 inline-flex items-center gap-1.5 rounded-xl border-2 border-dashed border-indigo-300 bg-indigo-50/70 px-2.5 py-0.5 align-middle font-heading text-xs font-extrabold text-indigo-700 shadow-sm"
                      >
                        <span className="rounded-md bg-indigo-200/70 px-1.5 py-0.5 text-[11px] font-black text-indigo-900">
                          ({pos})
                        </span>
                        <span className="tracking-widest text-indigo-400">
                          ________
                        </span>
                      </span>
                    );
                  }
                  return <span key={i}>{part}</span>;
                })}
            </div>
            <div className="flex items-center justify-between gap-4 pt-1">
              <p className="text-xs font-medium text-[#64748b]">
                💡 Bài đọc có các ô trống được đánh số <span className="font-bold text-indigo-600">(1), (2)...</span> để điền từ thích hợp.
              </p>
              <button
                type="button"
                onClick={() => {
                  setPreview(null);
                  onStart?.(preview);
                }}
                className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-[#6366f1] px-5 py-2.5 text-sm font-extrabold text-white shadow-[0_3px_0_#4338ca] transition hover:bg-[#4f46e5] active:translate-y-[2px] active:shadow-none"
              >
                Bắt đầu làm ngay →
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ClozeLauncher;