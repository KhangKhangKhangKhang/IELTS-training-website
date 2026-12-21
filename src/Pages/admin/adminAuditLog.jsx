import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Select, message } from "antd";
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  RefreshCw,
  ScrollText,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { Card, Badge, PillButton } from "@/components/magicpath/ielts-admin-dashboard/adminUI";
import { getAuditLogsAPI } from "@/services/apiAuditLog";
import { getAllUserAPI } from "@/services/apiUser";
import {
  AUDIT_ACTION_OPTIONS as ACTION_OPTIONS,
  AUDIT_TARGET_TYPE_OPTIONS as TARGET_TYPE_OPTIONS,
  formatAuditAction as humanAction,
  formatAuditTargetId as humanTargetId,
  formatAuditTargetType as humanTargetType,
  formatRole as humanRole,
} from "@/utils/humanLabels";

const ROLE_SORT_ORDER = { ADMIN: 0, GIAOVIEN: 1, USER: 2 };

const TIME_PRESETS = [
  { key: "all", label: "Mọi lúc" },
  { key: "today", label: "Hôm nay" },
  { key: "7d", label: "7 ngày qua" },
  { key: "30d", label: "30 ngày qua" },
  { key: "custom", label: "Chọn ngày..." },
];

const PAGE_SIZE_OPTIONS = [20, 50, 100];

const EMPTY_FILTERS = {
  action: "",
  targetType: "",
  actorId: "",
  targetId: "",
  fromDate: "",
  toDate: "",
};

const stripVietnamese = (str = "") =>
  String(str)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");

const toLocalDateInput = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const getPresetDates = (presetKey) => {
  const today = new Date();
  if (presetKey === "today") {
    const d = toLocalDateInput(today);
    return { fromDate: d, toDate: d };
  }
  if (presetKey === "7d") {
    const start = new Date(today);
    start.setDate(start.getDate() - 6);
    return { fromDate: toLocalDateInput(start), toDate: toLocalDateInput(today) };
  }
  if (presetKey === "30d") {
    const start = new Date(today);
    start.setDate(start.getDate() - 29);
    return { fromDate: toLocalDateInput(start), toDate: toLocalDateInput(today) };
  }
  return { fromDate: "", toDate: "" };
};

const kindFromAction = (action = "") => {
  const upper = action.toUpperCase();
  if (upper.includes("DELETE") || upper.includes("REMOVE")) return "delete";
  if (upper.includes("CREATE") || upper.includes("GRANT") || upper.includes("ADJUST")) {
    return "create";
  }
  return "update";
};

const roleTone = (role) => {
  if (role === "ADMIN") return "coral";
  if (role === "GIAOVIEN") return "cyan";
  return "slate";
};

const formatDateTime = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

const formatShortDate = (yyyyMmDd) => {
  if (!yyyyMmDd) return "";
  const [y, m, d] = yyyyMmDd.split("-");
  if (!y || !m || !d) return yyyyMmDd;
  return `${d}/${m}/${y}`;
};

const formatJson = (val) => {
  if (val === null || val === undefined) return null;
  try {
    return JSON.stringify(val, null, 2);
  } catch {
    return String(val);
  }
};

const buildPageNumbers = (current, totalPages) => {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  if (start > 2) pages.push("...");
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < totalPages - 1) pages.push("...");
  pages.push(totalPages);
  return pages;
};

const AdminAuditLog = () => {
  const navigate = useNavigate();

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [timePreset, setTimePreset] = useState("all");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [advancedTargetId, setAdvancedTargetId] = useState("");
  const [advancedActorId, setAdvancedActorId] = useState("");

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedLog, setSelectedLog] = useState(null);

  const requestSeqRef = useRef(0);

  useEffect(() => {
    let mounted = true;
    getAllUserAPI()
      .then((res) => {
        if (!mounted) return;
        const list = res?.data ?? res?.items ?? res ?? [];
        if (Array.isArray(list)) {
          setUsers(list);
        }
      })
      .catch(() => {
        // Non-blocking: filter still works without user directory
      });
    return () => {
      mounted = false;
    };
  }, []);

  const actorOptions = useMemo(() => {
    const map = new Map();

    users.forEach((u) => {
      const id = u.idUser ?? u.id;
      if (!id) return;
      const role = (u.role || "USER").toUpperCase();
      const name = u.nameUser || u.name || u.email || id;
      map.set(id, {
        value: id,
        name,
        email: u.email || "",
        role,
        label: `${name} (${humanRole(role)})`,
        searchText: stripVietnamese(`${name} ${u.email || ""} ${humanRole(role)} ${id}`),
      });
    });

    logs.forEach((l) => {
      if (!l.actorId || map.has(l.actorId)) return;
      const role = (l.actorRole || "SYSTEM").toUpperCase();
      const name = l.actorName || l.actorId;
      map.set(l.actorId, {
        value: l.actorId,
        name,
        email: "",
        role,
        label: `${name} (${humanRole(role)})`,
        searchText: stripVietnamese(`${name} ${humanRole(role)} ${l.actorId}`),
      });
    });

    return Array.from(map.values()).sort((a, b) => {
      const ra = ROLE_SORT_ORDER[a.role] ?? 9;
      const rb = ROLE_SORT_ORDER[b.role] ?? 9;
      if (ra !== rb) return ra - rb;
      return a.name.localeCompare(b.name, "vi");
    });
  }, [users, logs]);

  const fetchLogs = useCallback(async (targetPage, targetLimit, activeFilters) => {
    const seq = ++requestSeqRef.current;
    setLoading(true);
    setError("");

    try {
      const query = {
        page: targetPage,
        limit: targetLimit,
      };
      if (activeFilters.action.trim()) query.action = activeFilters.action.trim();
      if (activeFilters.targetType.trim()) {
        query.targetType = activeFilters.targetType.trim();
      }
      if (activeFilters.actorId.trim()) query.actorId = activeFilters.actorId.trim();
      if (activeFilters.targetId.trim()) query.targetId = activeFilters.targetId.trim();
      if (activeFilters.fromDate) {
        query.fromDate = new Date(`${activeFilters.fromDate}T00:00:00`).toISOString();
      }
      if (activeFilters.toDate) {
        query.toDate = new Date(`${activeFilters.toDate}T23:59:59.999`).toISOString();
      }

      const res = await getAuditLogsAPI(query);
      if (seq !== requestSeqRef.current) return;

      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res?.items)
          ? res.items
          : [];
      const nextTotal = typeof res?.total === "number" ? res.total : list.length;
      const nextTotalPages =
        typeof res?.totalPages === "number" && res.totalPages > 0
          ? res.totalPages
          : Math.max(1, Math.ceil(nextTotal / targetLimit));

      setLogs(list);
      setTotal(nextTotal);
      setTotalPages(nextTotalPages);
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      console.error("Failed to fetch audit logs:", err);
      const errMsg =
        err?.response?.data?.message || "Không tải được dữ liệu nhật ký hoạt động.";
      setError(Array.isArray(errMsg) ? errMsg.join(", ") : String(errMsg));
    } finally {
      if (seq === requestSeqRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchLogs(page, limit, filters);
  }, [fetchLogs, page, limit, filters]);

  useEffect(() => {
    if (!selectedLog) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSelectedLog(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedLog]);

  const updateFilter = (patch) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleTimePreset = (presetKey) => {
    setTimePreset(presetKey);
    if (presetKey === "custom") return;
    const { fromDate, toDate } = getPresetDates(presetKey);
    updateFilter({ fromDate, toDate });
  };

  const handleCustomDateChange = (field, value) => {
    const nextFrom = field === "fromDate" ? value : filters.fromDate;
    const nextTo = field === "toDate" ? value : filters.toDate;
    if (nextFrom && nextTo && nextFrom > nextTo) {
      message.warning("Ngày bắt đầu không được lớn hơn ngày kết thúc.");
      return;
    }
    setTimePreset("custom");
    updateFilter({ [field]: value });
  };

  const handleApplyAdvanced = (e) => {
    e.preventDefault();
    updateFilter({
      targetId: advancedTargetId.trim(),
      actorId: advancedActorId.trim() || filters.actorId,
    });
  };

  const handleResetAll = () => {
    setTimePreset("all");
    setAdvancedTargetId("");
    setAdvancedActorId("");
    setPage(1);
    setFilters(EMPTY_FILTERS);
  };

  const activeChips = useMemo(() => {
    const chips = [];
    if (filters.actorId) {
      const matched = actorOptions.find((a) => a.value === filters.actorId);
      chips.push({
        key: "actorId",
        label: `Người thực hiện: ${matched ? matched.name : filters.actorId}`,
        onRemove: () => {
          setAdvancedActorId("");
          updateFilter({ actorId: "" });
        },
      });
    }
    if (filters.action) {
      chips.push({
        key: "action",
        label: `Hành động: ${humanAction(filters.action)}`,
        onRemove: () => updateFilter({ action: "" }),
      });
    }
    if (filters.targetType) {
      chips.push({
        key: "targetType",
        label: `Mục thay đổi: ${humanTargetType(filters.targetType)}`,
        onRemove: () => updateFilter({ targetType: "" }),
      });
    }
    if (filters.fromDate || filters.toDate) {
      const presetLabel =
        timePreset !== "custom" && timePreset !== "all"
          ? TIME_PRESETS.find((p) => p.key === timePreset)?.label
          : `${filters.fromDate ? formatShortDate(filters.fromDate) : "..."} → ${
              filters.toDate ? formatShortDate(filters.toDate) : "..."
            }`;
      chips.push({
        key: "date",
        label: `Thời gian: ${presetLabel}`,
        onRemove: () => {
          setTimePreset("all");
          updateFilter({ fromDate: "", toDate: "" });
        },
      });
    }
    if (filters.targetId) {
      chips.push({
        key: "targetId",
        label: `Mã đối tượng: ${humanTargetId(filters.targetId)}`,
        onRemove: () => {
          setAdvancedTargetId("");
          updateFilter({ targetId: "" });
        },
      });
    }
    return chips;
  }, [filters, actorOptions, timePreset]);

  const hasActiveFilters = activeChips.length > 0;
  const startItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const endItem = Math.min(page * limit, total);
  const pageNumbers = buildPageNumbers(page, totalPages);

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#f1f1f6] via-[#eef2ff] to-[#f1f1f6] py-6 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-7xl space-y-5">
        {/* Header */}
        <Card className="!p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#a855f7] flex items-center justify-center text-white shadow-[0_4px_0_#4338ca] shrink-0">
                <ScrollText className="w-7 h-7" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-black text-[#1e1b4b]">
                    Nhật ký hoạt động (Audit Log)
                  </h1>
                  <Badge tone="indigo">{total.toLocaleString("vi-VN")} bản ghi</Badge>
                </div>
                <p className="text-sm text-[#64748b] font-medium mt-0.5">
                  Theo dõi ai đã thay đổi gì trong hệ thống và so sánh giá trị trước/sau.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <PillButton
                variant="ghost"
                size="sm"
                onClick={() => navigate("/admin/dashboard")}
              >
                <span className="inline-flex items-center gap-1.5">
                  <ArrowLeft className="w-4 h-4" />
                  Dashboard
                </span>
              </PillButton>
              <PillButton
                variant="primary"
                size="sm"
                onClick={() => fetchLogs(page, limit, filters)}
                disabled={loading}
              >
                <span className="inline-flex items-center gap-1.5">
                  <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
                  Làm mới
                </span>
              </PillButton>
            </div>
          </div>
        </Card>

        {/* Human-friendly Filters */}
        <Card className="space-y-4">
          {/* Quick time range row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1e1b4b] mr-1">
                <Calendar className="w-4 h-4 text-[#6366f1]" />
                Thời gian:
              </span>
              {TIME_PRESETS.map((preset) => {
                const active = timePreset === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => handleTimePreset(preset.key)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      active
                        ? "bg-[#6366f1] text-white shadow-[0_2px_0_#4338ca]"
                        : "bg-[#f1f1f6] text-[#64748b] hover:bg-[#e6e6ed]"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#64748b] hover:text-[#6366f1] transition-colors"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Tìm theo mã ID</span>
              {showAdvanced ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* Custom date pickers (only shown when user selects "Chọn ngày...") */}
          {timePreset === "custom" && (
            <div className="flex flex-wrap items-end gap-3 rounded-2xl bg-[#f8f8fc] border border-[#e6e6ed] p-3">
              <div className="min-w-[160px]">
                <label className="block text-[11px] font-bold text-[#64748b] mb-1">
                  Từ ngày
                </label>
                <input
                  type="date"
                  value={filters.fromDate}
                  onChange={(e) => handleCustomDateChange("fromDate", e.target.value)}
                  className="w-full rounded-xl border-2 border-[#e6e6ed] bg-white px-3 py-1.5 text-xs font-semibold text-[#1e1b4b] outline-none focus:border-[#6366f1]"
                />
              </div>
              <div className="min-w-[160px]">
                <label className="block text-[11px] font-bold text-[#64748b] mb-1">
                  Đến ngày
                </label>
                <input
                  type="date"
                  value={filters.toDate}
                  onChange={(e) => handleCustomDateChange("toDate", e.target.value)}
                  className="w-full rounded-xl border-2 border-[#e6e6ed] bg-white px-3 py-1.5 text-xs font-semibold text-[#1e1b4b] outline-none focus:border-[#6366f1]"
                />
              </div>
            </div>
          )}

          {/* Primary human dropdowns (auto-apply immediately) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#1e1b4b] mb-1.5">
                Người thực hiện
              </label>
              <Select
                showSearch
                allowClear
                className="w-full"
                size="large"
                placeholder="Tìm theo tên hoặc email..."
                value={filters.actorId || undefined}
                onChange={(val) => {
                  setAdvancedActorId(val || "");
                  updateFilter({ actorId: val || "" });
                }}
                filterOption={(input, option) =>
                  (option?.searchText || "").includes(stripVietnamese(input))
                }
                options={actorOptions.map((a) => ({
                  value: a.value,
                  label: a.label,
                  searchText: a.searchText,
                }))}
                notFoundContent="Không tìm thấy người dùng"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1e1b4b] mb-1.5">
                Hành động
              </label>
              <Select
                allowClear
                className="w-full"
                size="large"
                placeholder="Tất cả hành động"
                value={filters.action || undefined}
                onChange={(val) => updateFilter({ action: val || "" })}
                options={ACTION_OPTIONS}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#1e1b4b] mb-1.5">
                Mục thay đổi
              </label>
              <Select
                allowClear
                className="w-full"
                size="large"
                placeholder="Tất cả mục"
                value={filters.targetType || undefined}
                onChange={(val) => updateFilter({ targetType: val || "" })}
                options={TARGET_TYPE_OPTIONS}
              />
            </div>
          </div>

          {/* Collapsible technical ID lookup */}
          {showAdvanced && (
            <form
              onSubmit={handleApplyAdvanced}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end rounded-2xl bg-[#f8f8fc] border border-[#e6e6ed] p-3.5"
            >
              <div>
                <label className="block text-[11px] font-bold text-[#64748b] mb-1">
                  Mã đối tượng (Target ID)
                </label>
                <input
                  type="text"
                  value={advancedTargetId}
                  onChange={(e) => setAdvancedTargetId(e.target.value)}
                  placeholder="Dán mã đối tượng cần tra cứu..."
                  className="w-full rounded-xl border-2 border-[#e6e6ed] bg-white px-3 py-2 text-xs font-semibold text-[#1e1b4b] outline-none focus:border-[#6366f1]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[#64748b] mb-1">
                  Mã người dùng (Actor ID)
                </label>
                <input
                  type="text"
                  value={advancedActorId}
                  onChange={(e) => setAdvancedActorId(e.target.value)}
                  placeholder="Dán UUID người thực hiện..."
                  className="w-full rounded-xl border-2 border-[#e6e6ed] bg-white px-3 py-2 text-xs font-semibold text-[#1e1b4b] outline-none focus:border-[#6366f1]"
                />
              </div>
              <div className="flex items-center gap-2">
                <PillButton variant="primary" size="sm" type="submit">
                  Tra cứu ID
                </PillButton>
              </div>
            </form>
          )}

          {/* Active filter chips */}
          {hasActiveFilters && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#f1f1f6]">
              <span className="text-xs font-bold text-[#64748b]">Đang lọc:</span>
              {activeChips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#eef2ff] text-[#4338ca] px-3 py-1 text-xs font-bold"
                >
                  <span>{chip.label}</span>
                  <button
                    type="button"
                    onClick={chip.onRemove}
                    className="rounded-full hover:bg-[#c7d2fe] p-0.5 transition-colors"
                    aria-label={`Bỏ lọc ${chip.label}`}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={handleResetAll}
                className="text-xs font-bold text-[#ef4444] hover:underline ml-1"
              >
                Xóa tất cả
              </button>
            </div>
          )}
        </Card>

        {/* Table */}
        <Card>
          {error ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm font-bold text-[#ef4444]">{error}</p>
              <PillButton
                variant="ghost"
                size="sm"
                onClick={() => fetchLogs(page, limit, filters)}
              >
                Thử lại
              </PillButton>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-[11px] font-bold uppercase tracking-wide text-[#64748b] border-b-2 border-[#e6e6ed]">
                      <th className="py-2.5 pr-3">Thời gian</th>
                      <th className="py-2.5 pr-3">Người thực hiện</th>
                      <th className="py-2.5 pr-3">Hành động</th>
                      <th className="py-2.5 pr-3">Mục thay đổi</th>
                      <th className="py-2.5 pr-3">Loại</th>
                      <th className="py-2.5 text-right">Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="py-14 text-center text-sm font-bold text-[#64748b]"
                        >
                          Đang tải nhật ký...
                        </td>
                      </tr>
                    ) : logs.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="py-14 text-center text-sm font-bold text-[#94a3b8]"
                        >
                          {hasActiveFilters
                            ? "Không tìm thấy nhật ký nào khớp bộ lọc đang chọn."
                            : "Chưa có nhật ký nào."}
                        </td>
                      </tr>
                    ) : (
                      logs.map((log) => {
                        const kind = kindFromAction(log.action);
                        const role = log.actorRole || "SYSTEM";
                        return (
                          <tr
                            key={log.idAuditLog || `${log.createdAt}-${log.action}-${log.targetId}`}
                            onClick={() => setSelectedLog(log)}
                            className="border-b border-[#f1f1f6] hover:bg-[#f8f8fc] transition-colors cursor-pointer"
                          >
                            <td className="py-3 pr-3 text-xs font-bold text-[#64748b] whitespace-nowrap">
                              {formatDateTime(log.createdAt)}
                            </td>
                            <td className="py-3 pr-3">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-sm font-bold text-[#1e1b4b]">
                                  {log.actorName || "—"}
                                </span>
                                <Badge tone={roleTone(role)}>{humanRole(role)}</Badge>
                              </div>
                            </td>
                            <td className="py-3 pr-3">
                              <span className="inline-block text-xs font-bold text-[#4338ca] bg-[#eef2ff] px-2.5 py-1 rounded-lg">
                                {humanAction(log.action)}
                              </span>
                            </td>
                            <td className="py-3 pr-3">
                              <div className="text-sm font-semibold text-[#1e1b4b] whitespace-nowrap">
                                {humanTargetType(log.targetType)}
                              </div>
                              {log.targetId && (
                                <div className="text-xs text-[#64748b] truncate max-w-[240px]">
                                  {humanTargetId(log.targetId)}
                                </div>
                              )}
                            </td>
                            <td className="py-3 pr-3">
                              <Badge
                                tone={
                                  kind === "create"
                                    ? "green"
                                    : kind === "delete"
                                      ? "red"
                                      : "amber"
                                }
                              >
                                {kind === "create"
                                  ? "Tạo"
                                  : kind === "delete"
                                    ? "Xóa"
                                    : "Sửa"}
                              </Badge>
                            </td>
                            <td className="py-3 text-right">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedLog(log);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-[#6366f1] bg-[#eef2ff] hover:bg-[#e0e7ff] transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Xem
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="mt-4 pt-4 border-t border-[#f1f1f6] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#64748b]">
                  <span>
                    Hiển thị {startItem}–{endItem} / {total.toLocaleString("vi-VN")} mục
                  </span>
                  <label className="inline-flex items-center gap-1.5">
                    <span>Mỗi trang:</span>
                    <select
                      value={limit}
                      onChange={(e) => {
                        setLimit(Number(e.target.value));
                        setPage(1);
                      }}
                      className="rounded-lg border-2 border-[#e6e6ed] bg-white px-2 py-1 text-xs font-bold text-[#1e1b4b] outline-none focus:border-[#6366f1]"
                    >
                      {PAGE_SIZE_OPTIONS.map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border-2 border-[#e6e6ed] bg-white text-xs font-bold text-[#1e1b4b] hover:border-[#6366f1] disabled:opacity-40 disabled:pointer-events-none"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Trước
                  </button>

                  {pageNumbers.map((item, idx) =>
                    item === "..." ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-2 text-xs font-bold text-[#94a3b8]"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        disabled={loading}
                        onClick={() => setPage(item)}
                        className={`min-w-[34px] px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                          item === page
                            ? "bg-[#6366f1] text-white shadow-[0_2px_0_#4338ca]"
                            : "bg-white border-2 border-[#e6e6ed] text-[#64748b] hover:border-[#6366f1]"
                        }`}
                      >
                        {item}
                      </button>
                    ),
                  )}

                  <button
                    type="button"
                    disabled={page >= totalPages || loading}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border-2 border-[#e6e6ed] bg-white text-xs font-bold text-[#1e1b4b] hover:border-[#6366f1] disabled:opacity-40 disabled:pointer-events-none"
                  >
                    Sau
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Detail Modal */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-3xl bg-white border-2 border-[#e6e6ed] shadow-2xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#f1f1f6] pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#4338ca] bg-[#eef2ff] px-2.5 py-1 rounded-lg">
                    {humanAction(selectedLog.action)}
                  </span>
                  <Badge tone={roleTone(selectedLog.actorRole)}>
                    {humanRole(selectedLog.actorRole)}
                  </Badge>
                </div>
                <h2 className="text-lg font-black text-[#1e1b4b] mt-2">
                  Chi tiết bản ghi nhật ký
                </h2>
                <p className="text-xs font-medium text-[#64748b]">
                  {formatDateTime(selectedLog.createdAt)} ·{" "}
                  <span className="font-mono">{selectedLog.action}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="p-2 rounded-xl text-[#64748b] hover:bg-[#f1f1f6] hover:text-[#1e1b4b]"
                aria-label="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-[#f8f8fc] border border-[#e6e6ed] p-3">
                <div className="text-[10px] font-bold uppercase text-[#64748b]">
                  Người thực hiện
                </div>
                <div className="font-bold text-[#1e1b4b] mt-1">
                  {selectedLog.actorName || "—"}
                </div>
                {selectedLog.actorId && (
                  <div className="font-mono text-[11px] text-[#64748b] break-all mt-0.5">
                    ID: {selectedLog.actorId}
                  </div>
                )}
              </div>
              <div className="rounded-2xl bg-[#f8f8fc] border border-[#e6e6ed] p-3">
                <div className="text-[10px] font-bold uppercase text-[#64748b]">
                  Mục thay đổi
                </div>
                <div className="font-bold text-[#1e1b4b] mt-1">
                  {humanTargetType(selectedLog.targetType)}
                  {selectedLog.targetId ? ` · ${humanTargetId(selectedLog.targetId)}` : ""}
                </div>
                <div className="font-mono text-[11px] text-[#64748b] break-all mt-0.5">
                  {selectedLog.targetType}
                  {selectedLog.targetId ? ` / ${selectedLog.targetId}` : ""}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="text-xs font-extrabold text-[#64748b] mb-1.5">
                  Trước khi thay đổi
                </div>
                <pre className="rounded-2xl bg-[#f8f8fc] border border-[#e6e6ed] p-3 text-[11px] font-mono text-[#1e1b4b] overflow-x-auto max-h-64">
                  {formatJson(selectedLog.beforeValue) ?? "— (không có)"}
                </pre>
              </div>
              <div>
                <div className="text-xs font-extrabold text-[#64748b] mb-1.5">
                  Sau khi thay đổi
                </div>
                <pre className="rounded-2xl bg-[#f8f8fc] border border-[#e6e6ed] p-3 text-[11px] font-mono text-[#1e1b4b] overflow-x-auto max-h-64">
                  {formatJson(selectedLog.afterValue) ?? "— (không có)"}
                </pre>
              </div>
            </div>

            {selectedLog.metadata !== null && selectedLog.metadata !== undefined && (
              <div>
                <div className="text-xs font-extrabold text-[#64748b] mb-1.5">
                  Thông tin bổ sung (Metadata)
                </div>
                <pre className="rounded-2xl bg-[#f8f8fc] border border-[#e6e6ed] p-3 text-[11px] font-mono text-[#1e1b4b] overflow-x-auto max-h-48">
                  {formatJson(selectedLog.metadata)}
                </pre>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <span className="text-[11px] font-mono text-[#94a3b8]">
                Mã bản ghi: {selectedLog.idAuditLog || "—"}
              </span>
              <PillButton variant="ghost" size="sm" onClick={() => setSelectedLog(null)}>
                Đóng
              </PillButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAuditLog;
