import { useMemo, useState } from "react";
import { Card, Tag, PillButton } from "./queueUI";
import { ScoringDrawer } from "./queueScoring";

const TABS = [
  { key: "PENDING", label: "Chờ nhận", icon: "📥" },
  { key: "CLAIMED", label: "Đã nhận", icon: "📌" },
  { key: "IN_PROGRESS", label: "Đang chấm", icon: "✍️" },
  { key: "COMPLETED", label: "Đã chấm", icon: "✅" },
];

const SKILL_FILTERS = [
  { key: "ALL", label: "Tất cả" },
  { key: "WRITING", label: "✍️ Writing" },
  { key: "SPEAKING", label: "🗣️ Speaking" },
];

const PAGE_SIZE = 20;

export const IELTSTeacherGradingQueue = ({
  tickets = [],
  counts: countsProp,
  onClaim,
  onUnclaim,
  onLoadDetail,
  onSubmit,
  loading = false,
}) => {
  const [tab, setTab] = useState("PENDING");
  const [skillFilter, setSkillFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [scoring, setScoring] = useState(null);
  const [opening, setOpening] = useState(false);
  const [toast, setToast] = useState(false);
  const [toastTone, setToastTone] = useState("success");
  const [toastMsg, setToastMsg] = useState("Đã nộp điểm thành công!");

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (t.status !== tab) return false;
      if (skillFilter !== "ALL" && t.type !== skillFilter) return false;
      if (!q) return true;
      return (
        (t.student || "").toLowerCase().includes(q) ||
        (t.test || "").toLowerCase().includes(q) ||
        (t.teacher || "").toLowerCase().includes(q) ||
        (t.teacherEmail || "").toLowerCase().includes(q)
      );
    });
  }, [tickets, tab, skillFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = filteredRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const counts =
    countsProp || {
      PENDING: tickets.filter((t) => t.status === "PENDING").length,
      CLAIMED: tickets.filter((t) => t.status === "CLAIMED").length,
      IN_PROGRESS: tickets.filter((t) => t.status === "IN_PROGRESS").length,
      COMPLETED: tickets.filter((t) => t.status === "COMPLETED").length,
    };

  const showToast = (msg, tone = "success") => {
    setToastMsg(msg);
    setToastTone(tone);
    setToast(true);
    setTimeout(() => setToast(false), 2400);
  };

  const openScoring = async (ticket) => {
    setOpening(true);
    try {
      const detail = await onLoadDetail(ticket);
      setScoring({ ticket, detail });
    } catch {
      showToast("Không thể tải chi tiết bài làm.", "error");
    } finally {
      setOpening(false);
    }
  };

  const submit = async (payload) => {
    await onSubmit(scoring.ticket, payload);
    setScoring(null);
    showToast("Đã nộp điểm thành công!");
  };

  const handleClaim = async (t) => {
    if (onClaim) {
      try {
        await onClaim(t);
        showToast(`Đã nhận bài của ${t.student}`);
      } catch {
        showToast("Nhận bài thất bại", "error");
      }
    } else {
      showToast(`Đã nhận bài của ${t.student}`);
    }
  };

  const handleUnclaim = async (t) => {
    if (onUnclaim) {
      try {
        await onUnclaim(t);
        showToast(`Đã trả lại bài của ${t.student}`);
      } catch {
        showToast("Trả bài thất bại", "error");
      }
    } else {
      showToast(`Đã trả lại bài của ${t.student}`);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#f1f1f6] via-[#eef2ff] to-[#f1f1f6] py-6 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl space-y-5">
        {/* Header */}
        <Card className="p-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#06b6d4] flex items-center justify-center text-2xl shadow-[0_4px_0_#4338ca]">
              ⏱️
            </div>
            <div>
              <h1 className="text-2xl font-black text-[#1e1b4b]">
                Hàng đợi chấm bài
              </h1>
              <p className="text-sm text-[#64748b] font-medium">
                Danh sách bài Writing / Speaking chờ giáo viên chấm điểm và nhận xét
              </p>
            </div>
          </div>
        </Card>

        {/* Summary */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          <Summary icon="📥" label="Chờ nhận" value={counts.PENDING} tone="#f59e0b" />
          <Summary icon="📌" label="Đã nhận" value={counts.CLAIMED} tone="#06b6d4" />
          <Summary icon="✍️" label="Đang chấm" value={counts.IN_PROGRESS} tone="#a855f7" />
        </div>

        {/* Tabs + filters + table */}
        <Card className="p-5">
          <div className="flex gap-2 mb-4 flex-wrap">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  setTab(t.key);
                  setPage(1);
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-2xl text-sm font-extrabold transition-all ${
                  tab === t.key
                    ? "bg-[#6366f1] text-white shadow-[0_3px_0_#4338ca]"
                    : "bg-[#f1f1f6] text-[#64748b] hover:bg-[#e6e6ed]"
                }`}
              >
                <span>{t.icon}</span>
                {t.label}
                <span
                  className={`px-1.5 rounded-full text-[11px] ${
                    tab === t.key ? "bg-white/25" : "bg-white"
                  }`}
                >
                  {counts[t.key] || 0}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8]">
                🔍
              </span>
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm theo tên học viên, giáo viên hoặc đề thi..."
                className="w-full pl-9 pr-3 py-2 rounded-2xl border-2 border-[#e6e6ed] text-sm font-medium text-[#1e1b4b] focus:border-[#6366f1] outline-none"
              />
            </div>
            <div className="flex gap-1.5 flex-wrap">
              {SKILL_FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => {
                    setSkillFilter(f.key);
                    setPage(1);
                  }}
                  className={`px-3 py-2 rounded-2xl text-xs font-bold transition-all ${
                    skillFilter === f.key
                      ? "bg-[#6366f1] text-white shadow-[0_2px_0_#4338ca]"
                      : "bg-[#f1f1f6] text-[#64748b] hover:bg-[#e6e6ed]"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[640px]">
              <thead>
                <tr className="text-[10px] font-bold uppercase tracking-wide text-[#64748b] border-b-2 border-[#e6e6ed]">
                  <th className="py-2.5 pr-3">Kỹ năng</th>
                  <th className="py-2.5 pr-3">Học viên</th>
                  <th className="py-2.5 pr-3">Đề thi</th>
                  <th className="py-2.5 pr-3">Giáo viên</th>
                  <th className="py-2.5 pr-3">Band AI</th>
                  {tab === "COMPLETED" && <th className="py-2.5 pr-3">Band GV</th>}
                  <th className="py-2.5 pr-3">Ngày gửi</th>
                  <th className="py-2.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr
                    key={t.id}
                    className="border-b border-[#f1f1f6] hover:bg-[#f8f8fc] transition-colors"
                  >
                    <td className="py-3 pr-3">
                      <Tag tone={t.type === "WRITING" ? "writing" : "speaking"}>
                        {t.type === "WRITING" ? "✍️ Writing" : "🗣️ Speaking"}
                      </Tag>
                    </td>
                    <td className="py-3 pr-3 font-bold text-sm text-[#1e1b4b] whitespace-nowrap">
                      {t.student}
                    </td>
                    <td className="py-3 pr-3 text-sm text-[#64748b] font-medium">{t.test}</td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      {t.teacher ? (
                        <div>
                          <div className="font-bold text-sm text-[#1e1b4b]">{t.teacher}</div>
                          {t.teacherEmail && t.teacherEmail !== t.teacher && (
                            <div className="text-[11px] text-[#64748b] font-medium">
                              {t.teacherEmail}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-[#94a3b8]">—</span>
                      )}
                    </td>
                    <td className="py-3 pr-3 font-black text-[#6366f1]">
                      {typeof t.aiBand === "number" ? t.aiBand.toFixed(1) : "—"}
                    </td>
                    {tab === "COMPLETED" && (
                      <td className="py-3 pr-3 font-black text-[#10b981]">
                        {t.teacherBand != null
                          ? typeof t.teacherBand === "number"
                            ? t.teacherBand.toFixed(1)
                            : t.teacherBand
                          : "—"}
                      </td>
                    )}
                    <td className="py-3 pr-3 text-xs text-[#64748b] font-medium whitespace-nowrap">
                      {t.date}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      {t.status === "PENDING" && (
                        <PillButton variant="primary" onClick={() => handleClaim(t)}>
                          Nhận bài
                        </PillButton>
                      )}
                      {t.status === "CLAIMED" && (
                        <div className="inline-flex gap-1.5">
                          <PillButton variant="ghost" onClick={() => handleUnclaim(t)}>
                            Trả bài
                          </PillButton>
                          <PillButton variant="cyan" onClick={() => openScoring(t)} disabled={opening}>
                            Chấm ngay
                          </PillButton>
                        </div>
                      )}
                      {t.status === "IN_PROGRESS" && (
                        <div className="inline-flex gap-1.5">
                          <PillButton variant="ghost" onClick={() => handleUnclaim(t)}>
                            Trả bài
                          </PillButton>
                          <PillButton variant="primary" onClick={() => openScoring(t)} disabled={opening}>
                            Chấm tiếp
                          </PillButton>
                        </div>
                      )}
                      {t.status === "COMPLETED" && (
                        <PillButton variant="ghost" onClick={() => openScoring(t)} disabled={opening}>
                          Xem lại
                        </PillButton>
                      )}
                    </td>
                  </tr>
                ))}
                {!loading && rows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-[#94a3b8] font-bold">
                      {search.trim() || skillFilter !== "ALL"
                        ? "Không tìm thấy bài nào khớp bộ lọc."
                        : "Không có bài nào trong mục này."}
                    </td>
                  </tr>
                )}
                {loading && (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-[#94a3b8] font-bold">
                      Đang tải dữ liệu...
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {filteredRows.length > PAGE_SIZE && (
            <div className="mt-4 pt-3 border-t border-[#f1f1f6] flex items-center justify-between text-xs font-semibold text-[#64748b]">
              <span>
                Trang {safePage} / {totalPages} · {filteredRows.length} bài
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-xl border-2 border-[#e6e6ed] bg-white font-bold text-[#1e1b4b] hover:border-[#6366f1] disabled:opacity-40"
                >
                  ‹ Trước
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-xl border-2 border-[#e6e6ed] bg-white font-bold text-[#1e1b4b] hover:border-[#6366f1] disabled:opacity-40"
                >
                  Sau ›
                </button>
              </div>
            </div>
          )}
        </Card>
      </div>

      {scoring && (
        <ScoringDrawer
          ticket={scoring.ticket}
          detail={scoring.detail}
          onClose={() => setScoring(null)}
          onSubmit={submit}
        />
      )}

      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 text-white px-5 py-3 rounded-2xl font-extrabold text-sm shadow-2xl flex items-center gap-2 ${
            toastTone === "error" ? "bg-[#ef4444]" : "bg-[#10b981]"
          }`}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
};

function Summary({ icon, label, value, tone }) {
  return (
    <Card className="p-4 flex items-center gap-3">
      <div
        className="w-11 h-11 rounded-2xl flex items-center justify-center text-lg shrink-0"
        style={{ background: `${tone}1a` }}
      >
        {icon}
      </div>
      <div>
        <div className="text-2xl font-black text-[#1e1b4b] leading-none">{value}</div>
        <div className="text-xs font-bold uppercase tracking-wide text-[#64748b] mt-1">
          {label}
        </div>
      </div>
    </Card>
  );
}

export default IELTSTeacherGradingQueue;
