import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { message } from "antd";
import {
  Search,
  RotateCcw,
  Eye,
  ClipboardCheck,
  Award,
  CheckCircle2,
  Sparkles,
  BookOpen,
} from "lucide-react";
import { useAuth } from "@/context/authContext";
import { getTestResultByIdUserAPI } from "@/services/apiStatistics";
import { getStudentTicketsAPI } from "@/services/apiTeacherReview";
import { StartTestAPI } from "@/services/apiDoTest";
import { examAttemptPath } from "@/lib/examAttempt";
import { Skeleton } from "@/components/ui/skeleton";

const PAGE_SIZE = 10;

const SKILL_META = {
  READING: {
    label: "Reading",
    icon: "📖",
    pill: "bg-[#eef2ff] text-[#4338ca] border-[#c7d2fe]",
    box: "bg-[#6366f1]",
  },
  LISTENING: {
    label: "Listening",
    icon: "🎧",
    pill: "bg-[#cffafe] text-[#0e7490] border-[#a5f3fc]",
    box: "bg-[#06b6d4]",
  },
  WRITING: {
    label: "Writing",
    icon: "✍️",
    pill: "bg-[#fff1f2] text-[#e11d48] border-[#fecdd3]",
    box: "bg-[#fb7185]",
  },
  SPEAKING: {
    label: "Speaking",
    icon: "🎤",
    pill: "bg-[#f3e8ff] text-[#7e22ce] border-[#e9d5ff]",
    box: "bg-[#a855f7]",
  },
};

const SKILL_FILTERS = [
  { key: "ALL", label: "Tất cả" },
  { key: "READING", label: "📖 Reading" },
  { key: "LISTENING", label: "🎧 Listening" },
  { key: "WRITING", label: "✍️ Writing" },
  { key: "SPEAKING", label: "🎤 Speaking" },
];

function bandBadgeStyle(band) {
  if (typeof band !== "number" || !Number.isFinite(band) || band <= 0) {
    return "bg-slate-100 text-slate-500 border-slate-200";
  }
  if (band >= 7) return "bg-[#d1fae5] text-[#047857] border-[#a7f3d0]";
  if (band >= 5.5) return "bg-[#eef2ff] text-[#4338ca] border-[#c7d2fe]";
  if (band >= 4) return "bg-[#fef3c7] text-[#b45309] border-[#fde68a]";
  return "bg-[#fee2e2] text-[#b91c1c] border-[#fecaca]";
}

function formatDateVi(iso) {
  if (!iso) return { date: "—", time: "" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "—", time: "" };
  return {
    date: d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }),
    time: d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
  };
}

export function TestHistoryPanel({ onExploreTests, onCountChange }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [teacherTicketsByResult, setTeacherTicketsByResult] = useState({});
  const [loading, setLoading] = useState(true);
  const [skillFilter, setSkillFilter] = useState("ALL");
  const [onlyTeacherGraded, setOnlyTeacherGraded] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [retakingId, setRetakingId] = useState(null);

  useEffect(() => {
    if (!user?.idUser) return undefined;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const [histRes, ticketRes] = await Promise.allSettled([
          getTestResultByIdUserAPI(user.idUser),
          getStudentTicketsAPI(user.idUser, { limit: 50 }),
        ]);

        if (!cancelled) {
          if (histRes.status === "fulfilled") {
            const list = histRes.value?.data ?? histRes.value ?? [];
            const arr = Array.isArray(list) ? list : [];
            setItems(arr);
            onCountChange?.(arr.length);
          } else {
            message.error("Không thể tải lịch sử làm bài.");
          }

          if (ticketRes.status === "fulfilled") {
            const rawTickets =
              ticketRes.value?.data?.tickets ??
              ticketRes.value?.data ??
              ticketRes.value?.tickets ??
              [];
            const map = {};
            if (Array.isArray(rawTickets)) {
              for (const t of rawTickets) {
                if (!t?.idTestResult) continue;
                const status = String(t.status || "").toUpperCase();
                if (status === "CANCELLED") continue;
                const prev = map[t.idTestResult];
                // Prefer COMPLETED ticket over pending ones
                if (!prev || status === "COMPLETED") {
                  map[t.idTestResult] = t;
                }
              }
            }
            setTeacherTicketsByResult(map);
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.idUser]);

  const stats = useMemo(() => {
    const scored = items
      .map((item) => item.bandScore)
      .filter((b) => typeof b === "number" && Number.isFinite(b) && b > 0);
    const avgBand =
      scored.length > 0
        ? Math.round((scored.reduce((sum, b) => sum + b, 0) / scored.length) * 2) / 2
        : null;
    const bestBand = scored.length > 0 ? Math.max(...scored) : null;
    const teacherCompleted = items.filter(
      (i) => String(teacherTicketsByResult[i.idTestResult]?.status || "").toUpperCase() === "COMPLETED"
    ).length;
    return { total: items.length, avgBand, bestBand, teacherCompleted };
  }, [items, teacherTicketsByResult]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const type = String(item.test?.testType || "").toUpperCase();
      if (skillFilter !== "ALL" && type !== skillFilter) return false;
      if (onlyTeacherGraded) {
        const ticket = teacherTicketsByResult[item.idTestResult];
        if (!ticket || String(ticket.status || "").toUpperCase() !== "COMPLETED") {
          return false;
        }
      }
      if (q) {
        const title = String(item.test?.title || "").toLowerCase();
        if (!title.includes(q)) return false;
      }
      return true;
    });
  }, [items, skillFilter, onlyTeacherGraded, search, teacherTicketsByResult]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [skillFilter, onlyTeacherGraded, search]);

  const handleRetake = async (item) => {
    if (!user?.idUser || !item?.idTest || retakingId) return;
    try {
      setRetakingId(item.idTestResult);
      const res = await StartTestAPI(user.idUser, item.idTest, {});
      const idTestResult = res?.data?.idTestResult;
      if (idTestResult) {
        navigate(examAttemptPath(idTestResult));
      } else {
        message.error("Không thể khởi tạo bài thi mới.");
      }
    } catch (error) {
      console.error("Retake failed:", error);
      message.error("Lỗi khi bắt đầu làm lại đề thi.");
    } finally {
      setRetakingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Overview */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#eef2ff] text-[#4338ca] flex items-center justify-center shrink-0">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748b]">
              Tổng bài đã nộp
            </div>
            <div className="text-2xl font-black text-[#1e1b4b] leading-tight mt-0.5">
              {stats.total}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#ecfeff] text-[#0891b2] flex items-center justify-center shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748b]">
              Band trung bình
            </div>
            <div className="text-2xl font-black text-[#0e7490] leading-tight mt-0.5">
              {stats.avgBand != null ? stats.avgBand.toFixed(1) : "—"}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#d1fae5] text-[#059669] flex items-center justify-center shrink-0">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748b]">
              Band cao nhất
            </div>
            <div className="text-2xl font-black text-[#047857] leading-tight mt-0.5">
              {stats.bestBand != null ? stats.bestBand.toFixed(1) : "—"}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate("/teacher-review-history")}
          className="text-left bg-white rounded-3xl border-2 border-[#e6e6ed] hover:border-[#10b981] shadow-[0_3px_0_#e6e6ed] p-4 flex items-center gap-3.5 transition"
        >
          <div className="w-11 h-11 rounded-2xl bg-[#f3e8ff] text-[#7c3aed] flex items-center justify-center shrink-0">
            <ClipboardCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748b]">
              GV đã chấm
            </div>
            <div className="text-2xl font-black text-[#7c3aed] leading-tight mt-0.5 flex items-baseline gap-1.5">
              {stats.teacherCompleted}
              <span className="text-[11px] font-bold text-[#6366f1]">Chi tiết →</span>
            </div>
          </div>
        </button>
      </section>

      {/* Filter & Search Bar */}
      <section className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {SKILL_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setSkillFilter(f.key)}
              className={`px-3.5 py-2 rounded-2xl border-2 text-xs font-extrabold transition ${
                skillFilter === f.key
                  ? "bg-[#6366f1] border-[#6366f1] text-white shadow-[0_2px_0_#4338ca]"
                  : "bg-white border-[#e6e6ed] text-[#475569] hover:border-[#6366f1]"
              }`}
            >
              {f.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setOnlyTeacherGraded((v) => !v)}
            className={`px-3.5 py-2 rounded-2xl border-2 text-xs font-extrabold transition flex items-center gap-1.5 ${
              onlyTeacherGraded
                ? "bg-[#10b981] border-[#10b981] text-white shadow-[0_2px_0_#047857]"
                : "bg-[#f0fdf4] border-[#bbf7d0] text-[#047857] hover:border-[#10b981]"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            GV đã chấm ({stats.teacherCompleted})
          </button>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="h-4 w-4 text-[#94a3b8] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo tên bài thi..."
            className="w-full rounded-2xl border-2 border-[#e6e6ed] bg-white pl-10 pr-3.5 py-2 text-xs font-semibold text-[#1e1b4b] [color-scheme:light] outline-none focus:border-[#6366f1]"
          />
        </div>
      </section>

      {/* Main List / Table */}
      <section className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-2xl" />
            ))}
          </div>
        ) : pageItems.length === 0 ? (
          <div className="text-center py-14 px-6">
            <div className="text-5xl mb-3">📭</div>
            <div className="font-black text-[#1e1b4b] text-lg mb-1">
              {items.length === 0 ? "Bạn chưa hoàn thành bài thi nào" : "Không có bài thi khớp bộ lọc"}
            </div>
            <p className="text-sm text-[#64748b] mb-5 max-w-md mx-auto">
              {items.length === 0
                ? "Bắt đầu làm bài ở tab Kho đề thi để hệ thống lưu lại điểm Band và phân tích chi tiết."
                : "Thử đổi bộ lọc kỹ năng hoặc xóa từ khóa tìm kiếm."}
            </p>
            {items.length === 0 && (
              <button
                type="button"
                onClick={() => (onExploreTests ? onExploreTests() : navigate("/test"))}
                className="px-5 py-2.5 rounded-2xl bg-[#6366f1] text-white text-xs font-extrabold uppercase tracking-wide shadow-[0_3px_0_#4338ca] hover:brightness-110 transition"
              >
                Khám phá kho đề thi →
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Clean Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f8fafc] border-b-2 border-[#e6e6ed] text-[11px] font-extrabold uppercase tracking-wider text-[#64748b]">
                    <th className="py-3.5 pl-6 pr-3">Bài thi</th>
                    <th className="py-3.5 px-3">Kỹ năng</th>
                    <th className="py-3.5 px-3">Thời gian nộp</th>
                    <th className="py-3.5 px-3">Điểm số</th>
                    <th className="py-3.5 px-3">Đánh giá GV</th>
                    <th className="py-3.5 pl-3 pr-6 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f1f5f9]">
                  {pageItems.map((item) => {
                    const type = String(item.test?.testType || "").toUpperCase();
                    const meta = SKILL_META[type] || {
                      label: type || "IELTS",
                      icon: "📝",
                      pill: "bg-slate-100 text-slate-700 border-slate-200",
                      box: "bg-[#6366f1]",
                    };
                    const isObjective = type === "READING" || type === "LISTENING";
                    const dt = formatDateVi(item.finishedAt || item.createdAt);
                    const ticket = teacherTicketsByResult[item.idTestResult];
                    const ticketStatus = String(ticket?.status || "").toUpperCase();
                    const hasTeacherDone = ticketStatus === "COMPLETED";
                    const teacherDisplayName =
                      ticket?.teacher?.nameUser?.trim() ||
                      ticket?.teacher?.email?.trim() ||
                      null;

                    return (
                      <tr
                        key={item.idTestResult}
                        onClick={() => navigate(`/test/review/${item.idTestResult}`)}
                        className="hover:bg-[#f8faff] transition cursor-pointer group"
                      >
                        <td className="py-4 pl-6 pr-3 max-w-[300px]">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-10 h-10 rounded-xl ${meta.box} text-white shadow-[0_2px_0_rgba(0,0,0,0.14)] flex items-center justify-center text-lg shrink-0`}
                            >
                              {meta.icon}
                            </div>
                            <div className="min-w-0">
                              <div className="font-extrabold text-sm text-[#1e1b4b] truncate group-hover:text-[#4338ca] transition">
                                {item.test?.title || `Đề thi ${meta.label}`}
                              </div>
                              <div className="text-xs text-[#64748b] mt-0.5">
                                {isObjective
                                  ? `Đúng ${item.totalCorrect ?? 0}/${item.totalQuestions ?? 0} câu`
                                  : "Bài tự luận chấm AI"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-3 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-extrabold ${meta.pill}`}>
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-4 px-3 whitespace-nowrap">
                          <div className="text-xs font-bold text-[#1e1b4b]">{dt.date}</div>
                          <div className="text-[11px] text-[#94a3b8]">{dt.time}</div>
                        </td>
                        <td className="py-4 px-3 whitespace-nowrap">
                          <span className={`inline-flex items-center px-3 py-1 rounded-xl border text-sm font-black ${bandBadgeStyle(item.bandScore)}`}>
                            Band {typeof item.bandScore === "number" ? item.bandScore.toFixed(1) : "—"}
                          </span>
                        </td>
                        <td className="py-4 px-3 whitespace-nowrap">
                          {hasTeacherDone ? (
                            <div className="space-y-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  navigate(`/test/review/${item.idTestResult}?view=teacher`);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#d1fae5] border border-[#a7f3d0] text-[#047857] text-xs font-black hover:bg-[#a7f3d0]/70 transition cursor-pointer"
                              >
                                👨‍🏫 Band {typeof ticket.teacherBandScore === "number" ? ticket.teacherBandScore.toFixed(1) : "✓"}
                              </button>
                              {teacherDisplayName && (
                                <div className="text-[11px] font-bold text-[#047857]">
                                  GV: {teacherDisplayName}
                                </div>
                              )}
                            </div>
                          ) : ticketStatus === "CLAIMED" || ticketStatus === "IN_PROGRESS" ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-xl bg-[#cffafe] text-[#0e7490] text-[11px] font-extrabold">
                              ⏳ {teacherDisplayName ? `${teacherDisplayName}` : "GV"} đang chấm
                            </span>
                          ) : ticketStatus === "PENDING" ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-xl bg-[#fef3c7] text-[#b45309] text-[11px] font-extrabold">
                              ⏳ Chờ GV nhận
                            </span>
                          ) : (
                            <span className="text-xs text-[#cbd5e1] font-semibold">—</span>
                          )}
                        </td>
                        <td className="py-4 pl-3 pr-6 whitespace-nowrap text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/test/review/${item.idTestResult}`);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#eef2ff] text-[#4338ca] text-xs font-extrabold hover:bg-[#e0e7ff] transition"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Xem điểm
                            </button>
                            <button
                              type="button"
                              disabled={retakingId === item.idTestResult}
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleRetake(item);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border-2 border-[#e6e6ed] text-[#475569] text-xs font-extrabold hover:border-[#6366f1] hover:text-[#4338ca] transition disabled:opacity-50"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Làm lại
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-[#f1f5f9]">
              {pageItems.map((item) => {
                const type = String(item.test?.testType || "").toUpperCase();
                const meta = SKILL_META[type] || {
                  label: type || "IELTS",
                  icon: "📝",
                  pill: "bg-slate-100 text-slate-700 border-slate-200",
                  box: "bg-[#6366f1]",
                };
                const dt = formatDateVi(item.finishedAt || item.createdAt);
                const ticket = teacherTicketsByResult[item.idTestResult];
                const ticketStatus = String(ticket?.status || "").toUpperCase();
                const hasTeacherDone = ticketStatus === "COMPLETED";
                const teacherDisplayName =
                  ticket?.teacher?.nameUser?.trim() ||
                  ticket?.teacher?.email?.trim() ||
                  null;

                return (
                  <div
                    key={item.idTestResult}
                    onClick={() => navigate(`/test/review/${item.idTestResult}`)}
                    className="p-4 space-y-3 hover:bg-[#fafafc] cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-10 h-10 rounded-xl ${meta.box} text-white flex items-center justify-center text-lg shrink-0`}>
                          {meta.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="font-extrabold text-sm text-[#1e1b4b] truncate">
                            {item.test?.title || `Đề thi ${meta.label}`}
                          </div>
                          <div className="text-[11px] text-[#64748b]">
                            {meta.label} · {dt.date} {dt.time}
                          </div>
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-xl border text-xs font-black shrink-0 ${bandBadgeStyle(item.bandScore)}`}>
                        {typeof item.bandScore === "number" ? item.bandScore.toFixed(1) : "—"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {hasTeacherDone ? (
                        <span className="px-2.5 py-1 rounded-xl bg-[#d1fae5] text-[#047857] text-xs font-black truncate max-w-[60%]">
                          👨‍🏫 {teacherDisplayName ? `${teacherDisplayName}` : "GV"}: {ticket.teacherBandScore?.toFixed?.(1) ?? "✓"}
                        </span>
                      ) : ticketStatus === "CLAIMED" || ticketStatus === "IN_PROGRESS" ? (
                        <span className="px-2.5 py-1 rounded-xl bg-[#cffafe] text-[#0e7490] text-[11px] font-extrabold truncate max-w-[60%]">
                          ⏳ {teacherDisplayName ? `${teacherDisplayName}` : "GV"} đang chấm
                        </span>
                      ) : ticketStatus === "PENDING" ? (
                        <span className="px-2.5 py-1 rounded-xl bg-[#fef3c7] text-[#b45309] text-[11px] font-extrabold">
                          ⏳ Chờ GV nhận
                        </span>
                      ) : (
                        <span className="text-xs text-[#64748b]">
                          {type === "READING" || type === "LISTENING"
                            ? `Đúng ${item.totalCorrect ?? 0}/${item.totalQuestions ?? 0}`
                            : "Chấm AI"}
                        </span>
                      )}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/test/review/${item.idTestResult}`);
                          }}
                          className="px-3 py-1.5 rounded-xl bg-[#eef2ff] text-[#4338ca] text-xs font-extrabold"
                        >
                          Xem điểm
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleRetake(item);
                          }}
                          className="px-3 py-1.5 rounded-xl border border-[#e6e6ed] text-[#475569] text-xs font-extrabold"
                        >
                          Làm lại
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {totalPages > 1 && (
          <div className="px-6 py-4 bg-[#f8fafc] border-t border-[#e6e6ed] flex items-center justify-between text-xs font-bold text-[#64748b]">
            <span>
              Trang {safePage} / {totalPages} · Tổng {filtered.length} bài
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3.5 py-1.5 rounded-xl border-2 border-[#e6e6ed] bg-white hover:border-[#6366f1] disabled:opacity-40"
              >
                ← Trước
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3.5 py-1.5 rounded-xl border-2 border-[#e6e6ed] bg-white hover:border-[#6366f1] disabled:opacity-40"
              >
                Sau →
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default TestHistoryPanel;
