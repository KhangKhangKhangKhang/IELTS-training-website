import React, { useMemo, useState } from "react";
import { formatMonthLabel, formatVnd } from "@/lib/teacherEarnings";

const FONT_HEAD = { fontFamily: "Nunito" };

const formatDateTimeVi = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const PAGE_SIZE = 5;

const TeacherEarningsSection = ({
  earnings,
  selectedMonth,
  onSelectMonth,
  loading,
  onGoToQueue,
}) => {
  const [page, setPage] = useState(1);

  const monthStats = earnings?.selectedMonthStats || {
    month: selectedMonth,
    earnings: 0,
    completedCount: 0,
    writingCount: 0,
    speakingCount: 0,
    writingEarnings: 0,
    speakingEarnings: 0,
  };

  const trend = useMemo(
    () => (Array.isArray(earnings?.monthlyTrend) ? earnings.monthlyTrend : []),
    [earnings?.monthlyTrend],
  );
  const availableMonths = useMemo(
    () =>
      Array.isArray(earnings?.availableMonths) && earnings.availableMonths.length > 0
        ? earnings.availableMonths
        : selectedMonth
          ? [selectedMonth]
          : [],
    [earnings?.availableMonths, selectedMonth],
  );
  const tickets = useMemo(
    () => (Array.isArray(earnings?.monthTickets) ? earnings.monthTickets : []),
    [earnings?.monthTickets],
  );

  const maxTrendEarnings = useMemo(() => {
    const peak = Math.max(0, ...trend.map((m) => Number(m.earnings) || 0));
    return peak > 0 ? peak : 1;
  }, [trend]);

  const totalPages = Math.max(1, Math.ceil(tickets.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedTickets = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return tickets.slice(start, start + PAGE_SIZE);
  }, [tickets, safePage]);

  const handleMonthChange = (nextMonth) => {
    setPage(1);
    onSelectMonth?.(nextMonth);
  };

  const rates = earnings?.commissionRates || { writing: 50000, speaking: 40000 };

  return (
    <section className="bg-white rounded-2xl border border-[#eef0f4] shadow-[0_1px_3px_rgba(30,27,75,0.04)] overflow-hidden">
      <div className="h-1 bg-gradient-to-r from-[#10b981] via-[#6366f1] to-[#a855f7]" />
      <div className="p-5 sm:p-6 space-y-5">
        {/* Header + month filter */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#eef0f4]">
          <div className="min-w-0">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#059669]">
              💰 Thu nhập &amp; Thống kê chấm bài
            </div>
            <h2
              className="text-lg font-extrabold text-[#1e1b4b] leading-tight mt-0.5"
              style={FONT_HEAD}
            >
              Thù lao chấm bài theo tháng
            </h2>
            <p className="text-[13px] text-[#64748b] mt-1">
              Đơn giá hiện hành:{" "}
              <strong className="text-[#4338ca]">
                Writing {formatVnd(rates.writing)}/bài
              </strong>{" "}
              ·{" "}
              <strong className="text-[#047857]">
                Speaking {formatVnd(rates.speaking)}/bài
              </strong>
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <label
              htmlFor="teacher-earnings-month"
              className="text-xs font-extrabold text-[#64748b]"
            >
              Lọc theo tháng:
            </label>
            <select
              id="teacher-earnings-month"
              value={selectedMonth || ""}
              onChange={(e) => handleMonthChange(e.target.value)}
              disabled={loading}
              className="rounded-xl border-2 border-[#e2e8f0] bg-[#fafbff] px-3 py-2 text-xs font-extrabold text-[#1e1b4b] outline-none focus:border-[#6366f1] cursor-pointer"
            >
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  {formatMonthLabel(m)}
                  {m === earnings?.currentMonth ? " (Tháng này)" : ""}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Main 2-col body: 6-month trend chart (left) + Selected month details (right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* 6-month bar chart */}
          <div className="lg:col-span-5 rounded-2xl border border-[#eef0f4] bg-[#fafbff] p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#6366f1]">
                  Xu hướng 6 tháng gần nhất
                </div>
                <p className="text-[11px] text-[#64748b] mt-0.5">
                  Bấm vào từng cột để xem chi tiết tháng đó
                </p>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase text-[#94a3b8]">
                  Tích lũy từ app
                </div>
                <div
                  className="text-base font-black text-[#059669] tabular-nums"
                  style={FONT_HEAD}
                >
                  {loading ? "—" : formatVnd(earnings?.totalEarnings)}
                </div>
              </div>
            </div>

            {loading ? (
              <div className="h-44 flex items-center justify-center text-xs text-[#64748b]">
                Đang tải biểu đồ thu nhập...
              </div>
            ) : (
              <div className="h-48 flex items-end gap-2 pt-6 px-1">
                {trend.map((item) => {
                  const pct =
                    item.earnings > 0
                      ? Math.max(12, Math.round((item.earnings / maxTrendEarnings) * 100))
                      : 4;
                  const isSelected = item.month === selectedMonth;
                  return (
                    <button
                      key={item.month}
                      type="button"
                      onClick={() => handleMonthChange(item.month)}
                      title={`${item.fullLabel}: ${formatVnd(item.earnings)} (${item.completedCount} bài)`}
                      className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 group cursor-pointer"
                    >
                      <span
                        className={`text-[10px] font-extrabold tabular-nums transition ${
                          isSelected
                            ? "text-[#4338ca]"
                            : "text-[#64748b] group-hover:text-[#1e1b4b]"
                        }`}
                      >
                        {item.earnings > 0
                          ? `${Math.round(item.earnings / 1000)}k`
                          : "0"}
                      </span>
                      <div className="w-full flex-1 flex items-end justify-center">
                        <div
                          className={`w-full max-w-[38px] rounded-t-xl transition-all duration-300 ${
                            isSelected
                              ? "bg-gradient-to-t from-[#4f46e5] to-[#a855f7] shadow-[0_4px_12px_rgba(99,102,241,0.35)]"
                              : item.earnings > 0
                                ? "bg-indigo-200 group-hover:bg-indigo-400"
                                : "bg-slate-200/80"
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <div className="text-center leading-tight">
                        <div
                          className={`text-[11px] font-extrabold ${
                            isSelected ? "text-[#4338ca]" : "text-[#475569]"
                          }`}
                        >
                          {item.label}
                        </div>
                        <div className="text-[10px] font-semibold text-[#94a3b8]">
                          {item.completedCount} bài
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Lifetime Writing vs Speaking breakdown */}
            <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[#e6e6ed]">
              <div className="rounded-xl bg-white border border-[#eef0f4] p-3">
                <div className="text-[10px] font-extrabold uppercase text-[#6366f1]">
                  Tổng Writing đã chấm
                </div>
                <div
                  className="text-lg font-black text-[#1e1b4b] mt-0.5 tabular-nums"
                  style={FONT_HEAD}
                >
                  {loading ? "—" : `${earnings?.writingCount ?? 0} bài`}
                </div>
                <div className="text-[11px] font-bold text-[#059669] tabular-nums">
                  {loading ? "" : formatVnd(earnings?.writingEarnings)}
                </div>
              </div>
              <div className="rounded-xl bg-white border border-[#eef0f4] p-3">
                <div className="text-[10px] font-extrabold uppercase text-[#059669]">
                  Tổng Speaking đã chấm
                </div>
                <div
                  className="text-lg font-black text-[#1e1b4b] mt-0.5 tabular-nums"
                  style={FONT_HEAD}
                >
                  {loading ? "—" : `${earnings?.speakingCount ?? 0} bài`}
                </div>
                <div className="text-[11px] font-bold text-[#059669] tabular-nums">
                  {loading ? "" : formatVnd(earnings?.speakingEarnings)}
                </div>
              </div>
            </div>
          </div>

          {/* Selected Month breakdown + ticket table */}
          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl bg-gradient-to-br from-[#ecfdf5] to-[#d1fae5]/60 border border-[#a7f3d0] p-3.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#047857]">
                  Thu nhập {formatMonthLabel(selectedMonth)}
                </div>
                <div
                  className="text-2xl font-black text-[#065f46] mt-1 tabular-nums"
                  style={FONT_HEAD}
                >
                  {loading ? "—" : formatVnd(monthStats.earnings)}
                </div>
                <div className="text-[11px] font-bold text-[#047857] mt-0.5">
                  {monthStats.completedCount} bài hoàn thành
                </div>
              </div>

              <div className="rounded-2xl bg-[#eef2ff]/70 border border-[#c7d2fe] p-3.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
                  ✍️ Writing tháng này
                </div>
                <div
                  className="text-2xl font-black text-[#1e1b4b] mt-1 tabular-nums"
                  style={FONT_HEAD}
                >
                  {loading ? "—" : `${monthStats.writingCount} bài`}
                </div>
                <div className="text-[11px] font-bold text-[#4338ca] mt-0.5 tabular-nums">
                  {formatVnd(monthStats.writingEarnings)}
                </div>
              </div>

              <div className="rounded-2xl bg-[#fff1f2]/70 border border-[#fecdd3] p-3.5">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#be123c]">
                  🎤 Speaking tháng này
                </div>
                <div
                  className="text-2xl font-black text-[#1e1b4b] mt-1 tabular-nums"
                  style={FONT_HEAD}
                >
                  {loading ? "—" : `${monthStats.speakingCount} bài`}
                </div>
                <div className="text-[11px] font-bold text-[#be123c] mt-0.5 tabular-nums">
                  {formatVnd(monthStats.speakingEarnings)}
                </div>
              </div>
            </div>

            {/* Monthly graded tickets table */}
            <div className="rounded-2xl border border-[#eef0f4] overflow-hidden">
              <div className="px-4 py-2.5 bg-[#fafbff] border-b border-[#eef0f4] flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#1e1b4b]">
                  Chi tiết bài đã chấm · {formatMonthLabel(selectedMonth)} ({tickets.length})
                </span>
                {onGoToQueue && (
                  <button
                    type="button"
                    onClick={onGoToQueue}
                    className="text-[11px] font-extrabold text-[#6366f1] hover:underline cursor-pointer"
                  >
                    Vào hàng đợi chấm bài →
                  </button>
                )}
              </div>

              {loading ? (
                <div className="p-6 text-center text-xs text-[#64748b]">
                  Đang tải danh sách bài chấm...
                </div>
              ) : pagedTickets.length === 0 ? (
                <div className="p-6 text-center space-y-2">
                  <p className="text-sm font-bold text-[#475569]">
                    Chưa có bài chấm nào trong {formatMonthLabel(selectedMonth)}
                  </p>
                  <p className="text-xs text-[#94a3b8]">
                    Mỗi bài Writing hoặc Speaking bạn chấm xong sẽ tự động cộng thù lao vào đây.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#eef0f4]">
                  {pagedTickets.map((t) => (
                    <div
                      key={t.idTicket}
                      className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#fafbff] transition"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                              t.type === "WRITING"
                                ? "bg-indigo-50 text-[#4338ca]"
                                : "bg-rose-50 text-[#be123c]"
                            }`}
                          >
                            {t.type === "WRITING" ? "✍️ Writing" : "🎤 Speaking"}
                          </span>
                          <span className="text-xs font-extrabold text-[#1e1b4b] truncate">
                            {t.studentName}
                          </span>
                          {t.teacherBandScore != null && (
                            <span className="text-[11px] font-bold text-[#64748b]">
                              · Band {Number(t.teacherBandScore).toFixed(1)}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#64748b] truncate mt-0.5">
                          {t.testTitle} · Chấm ngày {formatDateTimeVi(t.submittedAt)}
                        </div>
                      </div>
                      <div
                        className="text-sm font-black text-[#059669] tabular-nums shrink-0"
                        style={FONT_HEAD}
                      >
                        +{formatVnd(t.commissionAmount)}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {totalPages > 1 && (
                <div className="px-4 py-2.5 border-t border-[#eef0f4] bg-[#fafbff] flex items-center justify-between text-[11px] text-[#64748b]">
                  <span>
                    Trang {safePage}/{totalPages}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="px-2.5 py-1 rounded-lg border border-[#e2e8f0] bg-white font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Trước
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="px-2.5 py-1 rounded-lg border border-[#e2e8f0] bg-white font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Sau
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TeacherEarningsSection;
