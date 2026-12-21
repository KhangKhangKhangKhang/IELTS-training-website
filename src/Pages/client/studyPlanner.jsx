import React, { useState, useEffect, useMemo, useContext, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/authContext";
import { getStudyPlanAPI, getDailyCompletionAPI, completeTaskAPI, calculateStudyPlanAPI } from "@/services/apiStudyPlanner";
import { CheckCircle, AlertTriangle, Sparkles, Flame } from "lucide-react";
import { message } from "antd";
import { buildStudyTaskRoute, getStudyDateKey, getStudyTaskStatus, isStudyTaskCompleted, needsStudyPlan, STUDY_ASSESSMENT_ROUTE } from "@/lib/studyPlannerState";
import { getAPITest } from "@/services/apiTest";
import { StartTestAPI } from "@/services/apiDoTest";
import { examAttemptPath } from "@/lib/examAttempt";
import { ACCURACY_BY_ASSESSED_COUNT, pickStarterTestsBySkill } from "@/lib/onboardingState";
import { motion as Motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";

// === Skill meta (icon emoji + color) — đồng bộ homePage ===
const SKILL_META = {
  READING: { icon: "📖", label: "Đọc", color: "bg-[#6366f1]" },
  LISTENING: { icon: "🎧", label: "Nghe", color: "bg-[#06b6d4]" },
  WRITING: { icon: "✍️", label: "Viết", color: "bg-[#fb7185]" },
  SPEAKING: { icon: "🎤", label: "Nói", color: "bg-[#a855f7]" },
  VOCABULARY: { icon: "📚", label: "Từ vựng", color: "bg-[#8b5cf6]" },
  GRAMMAR: { icon: "📝", label: "Ngữ pháp", color: "bg-[#f59e0b]" },
};

const SKILL_KEYS = ["READING", "LISTENING", "WRITING", "SPEAKING"];

const STAGE_META = {
  FOUNDATION: { label: "Nền tảng", icon: "🌱", color: "from-[#10b981] to-[#059669]" },
  SKILL_BUILDING: { label: "Rèn luyện", icon: "🎯", color: "from-[#6366f1] to-[#a855f7]" },
  INTEGRATION: { label: "Tích hợp", icon: "🧩", color: "from-[#f59e0b] to-[#d97706]" },
  EXAM_PREP: { label: "Luyện thi", icon: "🏆", color: "from-[#fb7185] to-[#e11d48]" },
};

// === Part / QuestionType label helpers ===
const PART_STATUS_STYLE = {
  strong: {
    pill: "bg-[#d1fae5] text-[#047857] border-[#6ee7b7]",
    label: "Mạnh",
  },
  medium: {
    pill: "bg-[#fef3c7] text-[#b45309] border-[#fcd34d]",
    label: "Trung bình",
  },
  weak: {
    pill: "bg-[#fee2e2] text-[#b91c1c] border-[#fca5a5]",
    label: "Cần cải thiện",
  },
  insufficient: {
    pill: "bg-[#f1f1f6] text-[#64748b] border-[#e2e8f0]",
    label: "Chưa đủ DL",
  },
};

const DIFFICULTY_LABELS = {
  easy: "Cơ bản",
  medium: "Vừa sức",
  hard: "Nâng cao",
};

const PACING_STYLE = {
  recovery: {
    pill: "bg-amber-400/25 border-amber-200/60 text-white",
    banner: "bg-[#fffbeb] border-[#fcd34d] text-[#92400e]",
    icon: "🌱",
  },
  steady: {
    pill: "bg-white/20 border-white/35 text-white",
    banner: "bg-[#eef2ff] border-[#a5b4fc] text-[#3730a3]",
    icon: "⚡",
  },
  accelerated: {
    pill: "bg-emerald-400/25 border-emerald-200/60 text-white",
    banner: "bg-[#ecfdf5] border-[#6ee7b7] text-[#065f46]",
    icon: "🚀",
  },
};

const formatQuestionTypeLabel = (qt) =>
  String(qt || "")
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

// === Reusable lesson row (MagicPath) ===
function TaskRow({ task, onClick, onToggle, statusInfo, toggling }) {
  const { completed, needsImprovement, accuracy } = statusInfo || {
    completed: false,
    needsImprovement: false,
    accuracy: null,
  };
  const meta = SKILL_META[task.type] || { icon: "📚", label: task.type || "Khác", color: "bg-[#6366f1]" };
  const badge = completed
    ? { label: "✓ Hoàn thành", tone: "bg-[#d1fae5] text-[#047857]" }
    : needsImprovement
      ? {
          label: `⚠ Chưa đạt${accuracy != null ? ` (${accuracy}%)` : ""}`,
          tone: "bg-[#fef3c7] text-[#b45309] border border-[#fcd34d]",
        }
      : { label: "Chưa làm", tone: "bg-[#f1f1f6] text-[#64748b]" };
  const diffLabel = task.difficulty ? (DIFFICULTY_LABELS[task.difficulty] || task.difficulty) : null;
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onClick(task)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick(task);
        }
      }}
      className={`flex items-start sm:items-center gap-3 bg-white p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
        completed
          ? "border-[#d1fae5] bg-[#f0fdf4]"
          : needsImprovement
            ? "border-[#fcd34d] bg-[#fffbeb]/70 hover:border-[#f59e0b] hover:shadow-[0_3px_0_#fde68a]"
            : "border-[#e6e6ed] hover:border-[#6366f1]/40 hover:shadow-[0_3px_0_#e6e6ed]"
      }`}
    >
      <button
        type="button"
        title={completed ? "Đánh dấu chưa hoàn thành" : "Đánh dấu hoàn thành"}
        onClick={(e) => { e.stopPropagation(); onToggle(task.id); }}
        disabled={toggling}
        className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl flex-none shadow-[0_3px_0_rgba(0,0,0,0.15)] transition-all ${
          completed
            ? "bg-[#10b981] shadow-[0_3px_0_#047857]"
            : needsImprovement
              ? "bg-[#f59e0b] shadow-[0_3px_0_#b45309] text-white"
              : `${meta.color}`
        }`}
      >
        {completed ? <CheckCircle className="w-6 h-6 text-white" /> : meta.icon}
      </button>
      <div className="flex-1 min-w-0">
        <div className={`font-extrabold text-sm ${completed ? "text-[#64748b] line-through" : "text-[#1e1b4b]"}`}>
          {task.name || "Bài tập"}
        </div>
        {needsImprovement ? (
          <div className="text-xs font-semibold text-[#b45309] line-clamp-2 mt-0.5">
            Bạn đã làm nhưng chưa đạt yêu cầu (≥ 60%) — hãy làm lại để hoàn thành mục tiêu hôm nay
          </div>
        ) : task.description ? (
          <div className="text-xs text-[#64748b] line-clamp-2 mt-0.5 leading-relaxed">
            {task.description}
          </div>
        ) : null}
        {!completed && task.reason && (
          <div className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-0.5 rounded-lg bg-[#eef2ff] text-[#4338ca] text-[11px] font-bold">
            <span>💡</span>
            <span>{task.reason}</span>
          </div>
        )}
        <div className="flex items-center gap-2 mt-1">
          {task.estimatedMinutes != null && (
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#64748b]">
              ⏱ {task.estimatedMinutes}p
            </span>
          )}
          {diffLabel && (
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#64748b]">
              · {diffLabel}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-col sm:flex-row items-end sm:items-center gap-2 shrink-0">
        <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${badge.tone}`}>
          {badge.label}
        </span>
        {!completed && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onClick(task); }}
            className={`hidden sm:inline-flex px-3 py-1.5 rounded-xl font-extrabold text-[10px] uppercase tracking-wide transition-all ${
              needsImprovement
                ? "bg-[#f59e0b] text-white shadow-[0_2px_0_#b45309] hover:brightness-105"
                : "bg-[#eef2ff] text-[#4338ca] hover:bg-[#e0e7ff]"
            }`}
          >
            {needsImprovement ? "Làm lại →" : "Làm ngay →"}
          </button>
        )}
      </div>
    </div>
  );
}

// === Stat card mini ===
function MiniStat({ icon, value, label, tone, loading }) {
  return (
    <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-4 flex flex-col items-center text-center">
      <div className={`w-10 h-10 rounded-xl ${tone} flex items-center justify-center text-base font-black mb-2`}>
        {icon}
      </div>
      <div className="text-2xl font-black text-[#1e1b4b]" style={{ fontFamily: "Nunito, sans-serif" }}>
        {loading ? "..." : (value ?? "—")}
      </div>
      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#64748b] mt-0.5">
        {label}
      </div>
    </div>
  );
}

const EmptyState = ({ icon, title, subtitle }) => (
  <div className="flex flex-col items-center justify-center py-8 text-center">
    <div className="w-12 h-12 bg-[#f1f1f6] rounded-full flex items-center justify-center mb-3 text-xl">
      {icon}
    </div>
    <p className="text-sm text-[#1e1b4b] font-extrabold" style={{ fontFamily: "Nunito, sans-serif" }}>{title}</p>
    {subtitle && <p className="text-xs text-[#64748b] mt-1">{subtitle}</p>}
  </div>
);

// === Day chip for weekly preview ===
function DayChip({ day, tasksCount, completedCount, isToday, isPast, isSelected, onSelect }) {
  const pct = tasksCount ? Math.round((completedCount / tasksCount) * 100) : 0;
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`relative rounded-2xl border-2 p-2 flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
        isSelected
          ? "border-[#6366f1] bg-[#eef2ff] shadow-[0_3px_0_#4338ca] ring-2 ring-[#6366f1]/30"
          : isToday
            ? "border-[#a5b4fc] bg-[#f5f3ff]"
            : isPast && pct === 100
              ? "border-[#10b981] bg-[#d1fae5]"
              : "border-[#e6e6ed] bg-white hover:border-[#a5b4fc]"
      }`}
    >
      <div className="text-[9px] font-extrabold uppercase tracking-wider text-[#64748b]">
        {day.weekday}
      </div>
      <div className="text-base font-black text-[#1e1b4b]" style={{ fontFamily: "Nunito, sans-serif" }}>
        {day.dayNum}
      </div>
      <div className={`text-[10px] font-extrabold mt-0.5 ${
        isSelected || isToday ? "text-[#4338ca]" : pct === 100 ? "text-[#047857]" : "text-[#64748b]"
      }`}>
        {day.isRestDay ? "Nghỉ" : tasksCount > 0 ? `${completedCount}/${tasksCount}` : "—"}
      </div>
      {pct === 100 && tasksCount > 0 && (
        <div className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#10b981] text-white text-[10px] flex items-center justify-center">✓</div>
      )}
    </button>
  );
}

// Hook chung: gọi getStudyPlanAPI cho 1 user, trả về data + loading + error + reload()
function useStudyPlan(idUser) {
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const reload = async () => {
    if (!idUser) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getStudyPlanAPI(idUser);
      setPlan(data);
    } catch (err) {
      console.error("Failed to fetch study plan:", err);
      const apiMsg = err?.response?.data?.message;
      setError(
        Array.isArray(apiMsg)
          ? apiMsg.join(", ")
          : apiMsg || "Không thể tải lộ trình học lúc này. Vui lòng thử lại.",
      );
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idUser]);
  return { plan, loading, error, reload };
}

// Context share plan xuống các sub-component để tránh duplicate fetch
const PlanContext = React.createContext(null);
function usePlanContext() {
  return useContext(PlanContext);
}

// === PROGRESSIVE SECTIONS ===

function PlanHeroSection({ onEdit }) {
  const { plan, loading } = usePlanContext();
  const { user } = useAuth();
  const navigate = useNavigate();

  const displayName = (user?.nameUser || user?.name || "").trim();
  const shortName = displayName ? displayName.split(/\s+/).slice(-2).join(" ") : "";
  const personalization = plan?.personalization;
  const pacing = personalization?.pacing;
  const pacingTheme = PACING_STYLE[pacing?.mode] || PACING_STYLE.steady;
  const focusedSplits = [
    personalization?.weeklySplit?.input?.isFocused ? personalization.weeklySplit.input : null,
    personalization?.weeklySplit?.output?.isFocused ? personalization.weeklySplit.output : null,
  ].filter(Boolean);

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#6366f1] via-[#a855f7] to-[#fb7185] rounded-3xl p-6 sm:p-7 text-white shadow-[0_4px_0_#4338ca]">
      <div className="absolute -top-12 -right-12 w-56 h-56 bg-white/10 rounded-full blur-3xl" />
      <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
      <div className="relative flex flex-col md:flex-row md:items-center gap-5">
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider opacity-95">
              🎯 Lộ trình cá nhân hóa
            </span>
            {!loading && pacing?.label && (
              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${pacingTheme.pill}`}>
                <span>{pacingTheme.icon}</span>
                <span>{pacing.label}</span>
                {pacing.recentAdherencePercent != null && (
                  <span className="opacity-90">({pacing.recentAdherencePercent}%)</span>
                )}
              </span>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl font-black mb-2" style={{ fontFamily: "Nunito, sans-serif" }}>
            {shortName ? `Lộ trình của ${shortName}` : "Lộ trình học của bạn"}
          </h1>
          <p className="opacity-95 text-sm mb-3 max-w-xl leading-relaxed">
            {personalization?.focusSummary || plan?.stageTheme || "Cá nhân hóa theo mục tiêu và tiến độ của bạn"}
          </p>

          {!loading && plan?.currentBand != null && (
            <div className="flex flex-wrap items-center gap-2 mb-4">
              {plan?.targetBand != null && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/20 backdrop-blur text-xs font-extrabold border border-white/25">
                  🎯 Band {Number(plan.currentBand).toFixed(1)} → {Number(plan.targetBand).toFixed(1)}
                </span>
              )}
              {plan?.daysUntilExam != null && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/20 backdrop-blur text-xs font-extrabold border border-white/25">
                  📅 Còn {plan.daysUntilExam} ngày
                </span>
              )}
              {focusedSplits.map((sp) => (
                <span
                  key={sp.primarySkill}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-white/20 backdrop-blur text-xs font-extrabold border border-white/25"
                >
                  {SKILL_META[sp.primarySkill]?.icon} Ưu tiên {SKILL_META[sp.primarySkill]?.label} {sp.primaryDays} buổi/tuần
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => navigate("/weakness")}
              className="bg-white/15 backdrop-blur text-white px-4 py-2 rounded-2xl font-extrabold uppercase tracking-wide text-xs border-2 border-white/30 hover:bg-white/25 transition-all cursor-pointer"
            >
              Xem điểm yếu
            </button>
            {onEdit && (
              <button
                onClick={onEdit}
                disabled={loading}
                className="bg-white text-[#4338ca] px-4 py-2 rounded-2xl font-extrabold uppercase tracking-wide text-xs shadow-[0_2px_0_rgba(0,0,0,0.25)] active:translate-y-[2px] transition-all disabled:opacity-70 cursor-pointer"
              >
                ✏️ Tinh chỉnh lộ trình
              </button>
            )}
          </div>
        </div>
        <div className="hidden md:block text-7xl lg:text-8xl flex-none">🧭</div>
      </div>
    </section>
  );
}

function PacingBannerSection() {
  const { plan, loading } = usePlanContext();
  if (loading || !plan?.personalization?.pacing) return null;
  const { pacing } = plan.personalization;
  if (pacing.mode === "steady") return null;

  const theme = PACING_STYLE[pacing.mode] || PACING_STYLE.steady;
  return (
    <section className={`rounded-3xl border-2 p-4 flex items-start gap-3 ${theme.banner}`}>
      <div className="text-2xl flex-none">{theme.icon}</div>
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-black uppercase tracking-wider">
            {pacing.label}
          </span>
          {pacing.recentAdherencePercent != null && (
            <span className="text-[11px] font-bold opacity-80">
              · 7 ngày qua hoàn thành {pacing.completedLast7Days} nhiệm vụ ({pacing.recentAdherencePercent}%)
            </span>
          )}
        </div>
        <p className="text-xs font-semibold mt-0.5 leading-relaxed opacity-95">
          {pacing.advice}
        </p>
      </div>
    </section>
  );
}

function MissingSkillsAlert({ idUser }) {
  const { plan, loading } = usePlanContext();
  const navigate = useNavigate();
  const [starterTests, setStarterTests] = useState(null);
  const [startingSkill, setStartingSkill] = useState(null);

  const missingCount = plan?.missingSkills?.length ?? 0;

  useEffect(() => {
    if (loading || missingCount === 0) return undefined;
    let cancelled = false;
    getAPITest()
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setStarterTests(pickStarterTestsBySkill(list));
      })
      .catch(() => {
        if (!cancelled) setStarterTests({});
      });
    return () => {
      cancelled = true;
    };
  }, [loading, missingCount]);

  if (loading) return null;
  if (!plan?.missingSkills?.length) return null;

  const assessedCount = Math.max(0, 4 - missingCount);
  const accuracyPercent = ACCURACY_BY_ASSESSED_COUNT[Math.min(assessedCount, 4)] ?? 0;

  const handleLaunchSkill = async (skill) => {
    if (!idUser || startingSkill) return;
    const starter = starterTests?.[skill];
    if (!starter?.idTest) {
      navigate("/startingPage");
      return;
    }
    setStartingSkill(skill);
    try {
      const res = await StartTestAPI(idUser, starter.idTest, {});
      const idTestResult = res?.data?.idTestResult;
      if (idTestResult) {
        message.success(`Bắt đầu đánh giá ${SKILL_META[skill]?.label || skill}!`);
        navigate(examAttemptPath(idTestResult));
      } else {
        navigate("/test");
      }
    } catch {
      message.error("Không thể bắt đầu bài thi lúc này.");
    } finally {
      setStartingSkill(null);
    }
  };

  return (
    <section className="bg-[#fff7ed] border-2 border-[#fdba74] rounded-3xl shadow-[0_3px_0_#fdba74] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#f59e0b] text-white flex items-center justify-center text-base shadow-[0_2px_0_#b45309]">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#b45309]">
              ⚠️ Hồ sơ đầu vào · {assessedCount}/4 kỹ năng · Độ chính xác lộ trình {accuracyPercent}%
            </div>
            <div className="text-sm font-extrabold text-[#1e1b4b]" style={{ fontFamily: "Nunito, sans-serif" }}>
              Bấm vào kỹ năng chưa đánh giá để làm bài ngay
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => navigate("/startingPage")}
          className="text-xs font-extrabold text-[#b45309] hover:underline cursor-pointer"
        >
          Mở trang khởi động →
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {plan.missingSkills.map((skill) => {
          const meta = SKILL_META[skill];
          const isBusy = startingSkill === skill;
          return (
            <button
              key={skill}
              type="button"
              disabled={Boolean(startingSkill)}
              onClick={() => handleLaunchSkill(skill)}
              className="px-3.5 py-2 rounded-full bg-white text-xs font-extrabold text-[#1e1b4b] border-2 border-[#fdba74] hover:border-[#f59e0b] hover:bg-[#fffbeb] flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
            >
              <span>{meta?.icon || "📚"}</span>
              <span>{meta?.label || skill}</span>
              <span className="text-[#b45309]">
                {isBusy ? "Đang mở..." : "· Làm ngay →"}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function StatsRowSection({ dailyTasks, completionMap, isRestDay, weeklyPlan = [] }) {
  const isTaskCompleted = (task) => isStudyTaskCompleted(task, completionMap);
  if (isRestDay && dailyTasks.length === 0) {
    const allWeekTasks = weeklyPlan.flatMap((d) => (Array.isArray(d.tasks) ? d.tasks : []));
    const weekCompleted = allWeekTasks.filter((t) => t.completed).length;
    const weekPct = allWeekTasks.length
      ? Math.round((weekCompleted / allWeekTasks.length) * 100)
      : 0;
    return (
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MiniStat icon="📋" value={allWeekTasks.length} label="Task cả tuần" tone="bg-[#eef2ff] text-[#4338ca]" loading={false} />
        <MiniStat icon="✓" value={weekCompleted} label="Đã xong tuần này" tone="bg-[#d1fae5] text-[#047857]" loading={false} />
        <MiniStat icon="📈" value={`${weekPct}%`} label="Tiến độ tuần" tone="bg-[#fef3c7] text-[#b45309]" loading={false} />
        <MiniStat icon="🌿" value="Nghỉ" label="Lịch Chủ Nhật" tone="bg-[#ecfdf5] text-[#047857]" loading={false} />
      </section>
    );
  }
  const completedCount = dailyTasks.filter(isTaskCompleted).length;
  const totalMinutes = dailyTasks.reduce((s, t) => s + (t.estimatedMinutes || 0), 0);
  const remainingMinutes = dailyTasks
    .filter((t) => !isTaskCompleted(t))
    .reduce((s, t) => s + (t.estimatedMinutes || 0), 0);
  const progressPercent = dailyTasks.length ? Math.round((completedCount / dailyTasks.length) * 100) : 0;
  return (
    <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <MiniStat icon="📋" value={dailyTasks.length} label="Tổng task" tone="bg-[#eef2ff] text-[#4338ca]" loading={false} />
      <MiniStat icon="✓" value={completedCount} label="Hoàn thành" tone="bg-[#d1fae5] text-[#047857]" loading={false} />
      <MiniStat icon="📈" value={`${progressPercent}%`} label="Tiến độ" tone="bg-[#fef3c7] text-[#b45309]" loading={false} />
      <MiniStat
        icon="⏱"
        value={remainingMinutes > 0 ? `${remainingMinutes}p` : (totalMinutes > 0 ? "✓" : "—")}
        label="Còn lại"
        tone="bg-[#fce7f3] text-[#be185d]"
        loading={false}
      />
    </section>
  );
}

function ProgressBarSection({ dailyTasks, completionMap, isRestDay, weeklyPlan = [] }) {
  const isTaskCompleted = (task) => isStudyTaskCompleted(task, completionMap);
  const showWeekly = isRestDay && dailyTasks.length === 0;
  const sourceTasks = showWeekly
    ? weeklyPlan.flatMap((d) => (Array.isArray(d.tasks) ? d.tasks : []))
    : dailyTasks;
  const completedCount = showWeekly
    ? sourceTasks.filter((t) => t.completed).length
    : dailyTasks.filter(isTaskCompleted).length;
  const progressPercent = sourceTasks.length
    ? Math.round((completedCount / sourceTasks.length) * 100)
    : 0;
  return (
    <section className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6366f1]">
            {showWeekly
              ? `🌿 Chủ Nhật · ${new Date().toLocaleDateString("vi-VN")} (Ngày nghỉ)`
              : `📅 Hôm nay · ${new Date().toLocaleDateString("vi-VN")}`}
          </div>
          <h2 className="text-xl font-black text-[#1e1b4b]" style={{ fontFamily: "Nunito, sans-serif" }}>
            {showWeekly ? "Tiến độ tuần này" : "Tiến độ hôm nay"}
          </h2>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#eef2ff] text-[#4338ca] font-extrabold text-xs border-2 border-[#a5b4fc]">
          <span>⏱</span> {completedCount} / {sourceTasks.length || 0}
        </div>
      </div>
      <div className="h-3 bg-[#f1f1f6] rounded-full overflow-hidden">
        <Motion.div
          className="h-full bg-gradient-to-r from-[#6366f1] to-[#a855f7] rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${progressPercent}%` }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        />
      </div>
      <div className="flex items-center justify-between mt-2 text-xs text-[#64748b]">
        <span>0%</span>
        <span className="font-extrabold text-[#4338ca]">{progressPercent}%</span>
        <span>100%</span>
      </div>
    </section>
  );
}

function StageCardSection() {
  const { plan, loading } = usePlanContext();
  if (loading) {
    return <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-5 space-y-3"><Skeleton className="h-5 w-32" /><Skeleton className="h-16 w-full" /></div>;
  }
  const stage = plan?.currentStage ? STAGE_META[plan.currentStage] : null;
  const stageProgressPct = plan?.stageProgress?.stageProgressPercent ?? 0;
  return (
    <section className="relative overflow-hidden bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#a855f7]">
            🚦 Giai đoạn hiện tại
          </div>
          <h2 className="text-xl font-black text-[#1e1b4b]" style={{ fontFamily: "Nunito, sans-serif" }}>
            {stage ? stage.label : "Chưa xác định"}
          </h2>
        </div>
        {stage && (
          <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${stage.color} text-white shadow-[0_3px_0_rgba(0,0,0,0.15)] flex items-center justify-center text-2xl`}>
            {stage.icon}
          </div>
        )}
      </div>
      {plan?.stageThemeDescription && (
        <p className="text-sm text-[#64748b] mb-3">{plan.stageThemeDescription}</p>
      )}
      {stageProgressPct > 0 && (
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-extrabold text-[#1e1b4b]">Tiến độ giai đoạn</span>
            <span className="font-extrabold text-[#4338ca]">{stageProgressPct}%</span>
          </div>
          <div className="h-2 bg-[#f1f1f6] rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#6366f1] to-[#a855f7] rounded-full"
              style={{ width: `${Math.min(100, stageProgressPct)}%` }}
            />
          </div>
        </div>
      )}
      {!stage && (
        <EmptyState
          icon="🚦"
          title="Chưa xác định giai đoạn"
          subtitle="Hoàn thành bài đánh giá để biết bạn đang ở đâu"
        />
      )}
    </section>
  );
}

function SkillsBreakdownSection({ dailyTasks, completionMap, isRestDay, weeklyPlan = [] }) {
  const showWeekly = isRestDay && dailyTasks.length === 0;
  const sourceTasks = showWeekly
    ? weeklyPlan.flatMap((d) => (Array.isArray(d.tasks) ? d.tasks : []))
    : dailyTasks;
  const tasksBySkill = {};
  sourceTasks.forEach((task) => {
    const skill = task.type || "OTHER";
    if (!tasksBySkill[skill]) tasksBySkill[skill] = [];
    tasksBySkill[skill].push(task);
  });
  const totalMinutes = sourceTasks.reduce((s, t) => s + (t.estimatedMinutes || 0), 0);
  return (
    <section>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-black text-[#1e1b4b]" style={{ fontFamily: "Nunito, sans-serif" }}>
          🎯 {showWeekly ? "Phân bổ theo kỹ năng (trong tuần)" : "Phân bổ theo kỹ năng"}
        </h2>
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#64748b]">
          {totalMinutes} phút tổng
        </span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {SKILL_KEYS.map((key) => {
          const meta = SKILL_META[key];
          const tasks = tasksBySkill[key] || [];
          const mins = tasks.reduce((sum, t) => sum + (t.estimatedMinutes || 0), 0);
          const done = showWeekly
            ? tasks.filter((t) => t.completed).length
            : tasks.filter((t) => isStudyTaskCompleted(t, completionMap)).length;
          return (
            <Motion.div
              key={key}
              whileHover={{ y: -3 }}
              className="relative bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] hover:border-[#6366f1]/40 hover:shadow-[0_5px_0_#e6e6ed] p-4 transition-all overflow-hidden"
            >
              <div className={`absolute -top-8 -right-8 w-24 h-24 ${meta.color} rounded-full opacity-20 blur-2xl`} />
              <div className="relative">
                <div className={`w-11 h-11 rounded-2xl ${meta.color} text-white shadow-[0_3px_0_rgba(0,0,0,0.15)] flex items-center justify-center text-xl mb-2`}>
                  {meta.icon}
                </div>
                <div className="text-sm font-extrabold text-[#1e1b4b]" style={{ fontFamily: "Nunito, sans-serif" }}>
                  {meta.label}
                </div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#64748b] mt-0.5">
                  {tasks.length > 0
                    ? `${done}/${tasks.length} ${showWeekly ? "buổi" : "task"}`
                    : "Chưa có"}
                </div>
                <div className="text-base font-black text-[#1e1b4b] mt-1.5" style={{ fontFamily: "Nunito, sans-serif" }}>
                  {mins > 0 ? `${mins} phút` : "—"}
                </div>
                {tasks.length > 0 && (
                  <div className="h-1.5 bg-[#f1f1f6] rounded-full overflow-hidden mt-2">
                    <div
                      className={`h-full ${meta.color} rounded-full`}
                      style={{ width: `${(done / tasks.length) * 100}%` }}
                    />
                  </div>
                )}
              </div>
            </Motion.div>
          );
        })}
      </div>
    </section>
  );
}

function DailyTasksSection({ dailyTasks, completionMap, onToggle, onClick, isRestDay, toggling, sm2Queue }) {
  const navigate = useNavigate();
  if (dailyTasks.length === 0) {
    const dueVocab = sm2Queue?.dueVocabCount ?? 0;
    const dueGrammar = sm2Queue?.dueGrammarCount ?? 0;
    return (
      <section className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6366f1]">
              {isRestDay ? "🌿 Ngày nghỉ (Chủ Nhật)" : "✅ Kế hoạch hôm nay"}
            </div>
            <h2 className="text-xl font-black text-[#1e1b4b]" style={{ fontFamily: "Nunito, sans-serif" }}>
              Danh sách công việc
            </h2>
          </div>
          <span className="px-3 py-1 rounded-xl bg-[#eef2ff] text-[#4338ca] font-extrabold text-xs border-2 border-[#a5b4fc]">
            {isRestDay ? "Ngày nghỉ" : "0 task"}
          </span>
        </div>
        {isRestDay ? (
          <div className="rounded-2xl bg-[#fffbeb] border-2 border-[#fde68a] p-5 text-center space-y-3">
            <div className="text-4xl">🌿</div>
            <div>
              <p className="text-sm font-extrabold text-[#92400e]">
                Hôm nay là Chủ Nhật — ngày nghỉ phục hồi trong lộ trình
              </p>
              <p className="text-xs text-[#b45309] mt-1 max-w-lg mx-auto leading-relaxed">
                Lịch học chính diễn ra từ Thứ 2 đến Thứ 7 (xem bên dưới ở mục Kế hoạch 7 ngày). Nếu vẫn muốn giữ nhịp học hôm nay, bạn có thể ôn nhẹ các mục đến hạn:
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => navigate("/vocab-daily")}
                className="px-3.5 py-2 rounded-xl bg-white border-2 border-[#ddd6fe] text-[#6d28d9] font-extrabold text-xs hover:bg-[#f5f3ff] transition-all cursor-pointer"
              >
                📚 {dueVocab > 0 ? `Ôn ${dueVocab} từ vựng đến hạn` : "Ôn Flashcard từ vựng"} →
              </button>
              <button
                type="button"
                onClick={() => navigate("/grammar-practice")}
                className="px-3.5 py-2 rounded-xl bg-white border-2 border-[#fde68a] text-[#b45309] font-extrabold text-xs hover:bg-[#fef3c7] transition-all cursor-pointer"
              >
                📝 {dueGrammar > 0 ? `Ôn ${dueGrammar} bài ngữ pháp đến hạn` : "Luyện nhanh ngữ pháp"} →
              </button>
            </div>
          </div>
        ) : (
          <EmptyState
            icon="📅"
            title="Chưa có nhiệm vụ hôm nay"
            subtitle="Xem kế hoạch các ngày học trong tuần ở bên dưới."
          />
        )}
      </section>
    );
  }
  return (
    <section className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6366f1]">
            ✅ Kế hoạch hôm nay
          </div>
          <h2 className="text-xl font-black text-[#1e1b4b]" style={{ fontFamily: "Nunito, sans-serif" }}>
            Danh sách công việc
          </h2>
        </div>
        <span className="px-3 py-1 rounded-xl bg-[#eef2ff] text-[#4338ca] font-extrabold text-xs border-2 border-[#a5b4fc]">
          {dailyTasks.length} task
        </span>
      </div>
      <div className="space-y-2.5">
        {dailyTasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            statusInfo={getStudyTaskStatus(task, completionMap)}
            onClick={onClick}
            onToggle={onToggle}
            toggling={toggling}
          />
        ))}
      </div>
    </section>
  );
}

function WeeklyPreviewSection({ onTaskClick }) {
  const { plan, loading, completionMap } = usePlanContext();
  const today = getStudyDateKey();
  const [selectedDate, setSelectedDate] = useState(today);

  const weekDays = useMemo(
    () =>
      (plan?.weeklyPlan || []).map((day) => {
        const date = new Date(`${day.date}T00:00:00Z`);
        const isToday = day.date === today;
        const rawTasks = Array.isArray(day.tasks) ? day.tasks : [];
        const tasks = isToday
          ? rawTasks.map((task) => ({
              ...task,
              completed: isStudyTaskCompleted(task, completionMap),
            }))
          : rawTasks;
        return {
          key: day.date,
          weekday: day.dayName,
          dayNum: date.getUTCDate(),
          monthNum: date.getUTCMonth() + 1,
          isToday,
          isPast: day.date < today,
          isRestDay: Boolean(day.isRestDay),
          tasks,
          tasksCount: tasks.length,
          completedCount: tasks.filter((task) => task.completed).length,
        };
      }),
    [plan?.weeklyPlan, today, completionMap],
  );

  const activeDay =
    weekDays.find((d) => d.key === selectedDate) ||
    weekDays.find((d) => d.isToday) ||
    weekDays[0] ||
    null;

  if (loading) {
    return <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-5"><Skeleton className="h-28 w-full" /></div>;
  }

  return (
    <section className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#06b6d4]">
            📆 Tuần này
          </div>
          <h2 className="text-xl font-black text-[#1e1b4b]" style={{ fontFamily: "Nunito, sans-serif" }}>
            Kế hoạch 7 ngày
          </h2>
        </div>
        <span className="text-[11px] font-bold text-[#64748b]">
          Bấm vào từng ngày để xem trước lịch học & đề gợi ý
        </span>
      </div>
      <div className="grid grid-cols-7 gap-2">
        {weekDays.map((day) => (
          <DayChip
            key={day.key}
            day={day}
            tasksCount={day.tasksCount}
            completedCount={day.completedCount}
            isToday={day.isToday}
            isPast={day.isPast}
            isSelected={activeDay?.key === day.key}
            onSelect={() => setSelectedDate(day.key)}
          />
        ))}
      </div>

      {activeDay && (
        <div className="mt-4 pt-4 border-t-2 border-[#f1f1f6]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-[#1e1b4b]" style={{ fontFamily: "Nunito, sans-serif" }}>
                {activeDay.weekday} · {String(activeDay.dayNum).padStart(2, "0")}/{String(activeDay.monthNum).padStart(2, "0")}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${
                  activeDay.isToday
                    ? "bg-[#eef2ff] text-[#4338ca]"
                    : activeDay.isRestDay
                      ? "bg-[#fef3c7] text-[#b45309]"
                      : activeDay.isPast
                        ? "bg-[#f1f1f6] text-[#64748b]"
                        : "bg-[#ecfeff] text-[#0e7490]"
                }`}
              >
                {activeDay.isToday
                  ? "Hôm nay"
                  : activeDay.isRestDay
                    ? "Ngày nghỉ"
                    : activeDay.isPast
                      ? "Đã qua"
                      : "Xem trước"}
              </span>
            </div>
            {!activeDay.isRestDay && (
              <span className="text-xs font-extrabold text-[#64748b]">
                {activeDay.tasks.reduce((s, t) => s + (t.estimatedMinutes || 0), 0)} phút · {activeDay.tasksCount} nhiệm vụ
              </span>
            )}
          </div>

          {activeDay.isRestDay ? (
            <div className="rounded-2xl bg-[#fffbeb] border border-[#fde68a] p-3.5 text-xs font-semibold text-[#92400e]">
              🌿 Chủ Nhật là ngày nghỉ để củng cố trí nhớ dài hạn. Nếu có hứng, bạn chỉ cần mở ôn nhẹ vài thẻ Flashcard là đủ!
            </div>
          ) : (
            <div className="space-y-2">
              {activeDay.tasks.map((task) => {
                const meta = SKILL_META[task.type] || { icon: "📚", label: task.type, color: "bg-[#6366f1]" };
                return (
                  <div
                    key={task.id}
                    className={`flex items-center gap-3 p-2.5 rounded-2xl border transition-all ${
                      task.completed
                        ? "border-[#d1fae5] bg-[#f0fdf4]"
                        : "border-[#e6e6ed] bg-[#fafafc] hover:border-[#a5b4fc]"
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-xl ${task.completed ? "bg-[#10b981]" : meta.color} text-white flex items-center justify-center text-base flex-none`}>
                      {task.completed ? "✓" : meta.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`text-xs font-extrabold ${task.completed ? "text-[#64748b] line-through" : "text-[#1e1b4b]"}`}>
                        {task.name}
                      </div>
                      <div className="text-[11px] text-[#64748b] line-clamp-1 mt-0.5">
                        {task.description || task.reason}
                      </div>
                    </div>
                    <span className="text-[10px] font-extrabold text-[#64748b] shrink-0">
                      {task.estimatedMinutes}p
                    </span>
                    {onTaskClick && !task.completed && (
                      <button
                        type="button"
                        onClick={() => onTaskClick(task)}
                        className="px-2.5 py-1 rounded-xl bg-white border border-[#c7d2fe] text-[#4338ca] text-[10px] font-extrabold hover:bg-[#eef2ff] cursor-pointer shrink-0"
                      >
                        Mở →
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function PersonalizationInsightsSection() {
  const { plan, loading } = usePlanContext();
  const navigate = useNavigate();
  if (loading || !plan?.personalization) return null;

  const { criterionWeaknesses, sm2Queue, weeklySplit } = plan.personalization;
  const writingCriteria = criterionWeaknesses?.WRITING?.criteria || [];
  const speakingCriteria = criterionWeaknesses?.SPEAKING?.criteria || [];
  const writingWeakKey = criterionWeaknesses?.WRITING?.weakest?.key;
  const speakingWeakKey = criterionWeaknesses?.SPEAKING?.weakest?.key;

  const renderCriterionBlock = (title, icon, criteria, weakestKey, skillSlug) => (
    <div className="rounded-2xl border-2 border-[#f1f1f6] bg-[#fafafc] p-3.5">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <span className="text-xs font-black text-[#1e1b4b]">
          {icon} {title}
        </span>
        {criteria.length === 0 && (
          <button
            type="button"
            onClick={() => navigate(`/test?skill=${skillSlug}`)}
            className="text-[10px] font-extrabold text-[#4338ca] hover:underline cursor-pointer"
          >
            Làm 1 bài →
          </button>
        )}
      </div>
      {criteria.length === 0 ? (
        <p className="text-[11px] text-[#64748b]">
          Chưa có bài {title.toLowerCase()} được chấm 4 tiêu chí.
        </p>
      ) : (
        <div className="space-y-2">
          {criteria.map((c) => {
            const isWeakest = c.key === weakestKey;
            const pct = Math.min(100, Math.round((c.avgScore / 9) * 100));
            return (
              <div key={c.key}>
                <div className="flex items-center justify-between text-[11px] mb-0.5">
                  <span className={`font-bold ${isWeakest ? "text-[#be123c]" : "text-[#1e1b4b]"}`}>
                    {c.label} {isWeakest && <span className="text-[10px] font-extrabold text-[#be123c]">· Chú ý</span>}
                  </span>
                  <span className={`font-black ${isWeakest ? "text-[#be123c]" : "text-[#4338ca]"}`}>
                    {c.avgScore.toFixed(1)}
                  </span>
                </div>
                <div className="h-1.5 bg-[#e6e6ed] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${isWeakest ? "bg-[#fb7185]" : "bg-[#6366f1]"}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-5">
        <div className="mb-3">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#fb7185]">
            🎯 Chẩn đoán 4 tiêu chí chấm điểm
          </div>
          <h2 className="text-lg font-black text-[#1e1b4b]" style={{ fontFamily: "Nunito, sans-serif" }}>
            Điểm mạnh / yếu khi Viết & Nói
          </h2>
        </div>
        <div className="space-y-3">
          {renderCriterionBlock("Kỹ năng Viết", "✍️", writingCriteria, writingWeakKey, "writing")}
          {renderCriterionBlock("Kỹ năng Nói", "🎤", speakingCriteria, speakingWeakKey, "speaking")}
        </div>
      </div>

      <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-5 flex flex-col justify-between gap-4">
        <div>
          <div className="mb-3">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#8b5cf6]">
              🧠 Lịch ôn tập & Tỷ trọng tuần
            </div>
            <h2 className="text-lg font-black text-[#1e1b4b]" style={{ fontFamily: "Nunito, sans-serif" }}>
              Hàng đợi đến hạn hôm nay
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-2.5 mb-4">
            <button
              type="button"
              onClick={() => navigate("/vocab-daily")}
              className="text-left rounded-2xl border-2 border-[#ddd6fe] bg-[#f5f3ff] hover:border-[#8b5cf6] p-3 transition-all cursor-pointer"
            >
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6d28d9]">
                📚 Từ vựng đến hạn
              </div>
              <div className="text-2xl font-black text-[#1e1b4b] mt-0.5" style={{ fontFamily: "Nunito, sans-serif" }}>
                {sm2Queue?.dueVocabCount ?? 0}
              </div>
              <div className="text-[11px] font-semibold text-[#64748b] mt-0.5">
                {sm2Queue?.strugglingVocabCount > 0
                  ? `${sm2Queue.strugglingVocabCount} từ hay quên`
                  : sm2Queue?.dueVocabCount > 0
                    ? "Ôn ngay hôm nay →"
                    : "Học từ mới →"}
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate("/grammar-practice")}
              className="text-left rounded-2xl border-2 border-[#fde68a] bg-[#fffbeb] hover:border-[#f59e0b] p-3 transition-all cursor-pointer"
            >
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#b45309]">
                📝 Ngữ pháp đến hạn
              </div>
              <div className="text-2xl font-black text-[#1e1b4b] mt-0.5" style={{ fontFamily: "Nunito, sans-serif" }}>
                {sm2Queue?.dueGrammarCount ?? 0}
              </div>
              <div className="text-[11px] font-semibold text-[#64748b] mt-0.5">
                {sm2Queue?.dueGrammarCount > 0 ? "Ôn bài tập ngay →" : "Luyện chủ điểm mới →"}
              </div>
            </button>
          </div>

          {weeklySplit && (
            <div className="rounded-2xl border-2 border-[#f1f1f6] bg-[#fafafc] p-3.5 space-y-2.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#64748b]">
                Phân bổ 6 ngày học / tuần
              </div>
              {[
                { label: "Đọc / Nghe", split: weeklySplit.input },
                { label: "Viết / Nói", split: weeklySplit.output },
              ].map(({ label, split }) => (
                <div key={label} className="text-xs">
                  <div className="flex items-center justify-between font-bold text-[#1e1b4b] mb-1">
                    <span>
                      {SKILL_META[split.primarySkill]?.icon} {SKILL_META[split.primarySkill]?.label}{" "}
                      <strong>{split.primaryDays} buổi</strong> · {SKILL_META[split.secondarySkill]?.icon}{" "}
                      {SKILL_META[split.secondarySkill]?.label} <strong>{split.secondaryDays} buổi</strong>
                    </span>
                    {split.isFocused && (
                      <span className="px-2 py-0.5 rounded-full bg-[#fee2e2] text-[#b91c1c] text-[10px] font-extrabold">
                        Ưu tiên kéo điểm
                      </span>
                    )}
                  </div>
                  <div className="h-2 bg-[#e6e6ed] rounded-full overflow-hidden flex">
                    <div
                      className={SKILL_META[split.primarySkill]?.color || "bg-[#6366f1]"}
                      style={{ width: `${(split.primaryDays / 6) * 100}%` }}
                    />
                    <div
                      className={`${SKILL_META[split.secondarySkill]?.color || "bg-[#a855f7]"} opacity-50`}
                      style={{ width: `${(split.secondaryDays / 6) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function StrandBalanceSection() {
  const { plan, loading } = usePlanContext();
  if (loading || !plan?.fourStrandBalance) return null;
  return (
    <section className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#fb7185]">
            ⚖️ Phân bổ thời gian
          </div>
          <h2 className="text-xl font-black text-[#1e1b4b]" style={{ fontFamily: "Nunito, sans-serif" }}>
            4 nhóm kỹ năng
          </h2>
        </div>
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#64748b]">
          {plan?.dailyMinutes ?? 0} phút/ngày
        </span>
      </div>
      <div className="space-y-3">
        {[
          { name: "Đọc & Nghe", minutes: plan.fourStrandBalance.input, color: "bg-[#6366f1]", icon: "📖" },
          { name: "Viết & Nói", minutes: plan.fourStrandBalance.output, color: "bg-[#fb7185]", icon: "✍️" },
          { name: "Từ vựng & Ngữ pháp", minutes: plan.fourStrandBalance.language, color: "bg-[#a855f7]", icon: "📚" },
          { name: "Luyện tốc độ", minutes: plan.fourStrandBalance.fluency, color: "bg-[#f59e0b]", icon: "⚡" },
        ].map((strand) => {
          const pct = plan.dailyMinutes ? (strand.minutes / plan.dailyMinutes) * 100 : 0;
          return (
            <div key={strand.name} className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl ${strand.color} text-white shadow-[0_2px_0_rgba(0,0,0,0.15)] flex items-center justify-center text-base flex-none`}>
                {strand.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-extrabold text-[#1e1b4b]">{strand.name}</span>
                  <span className="text-xs font-extrabold text-[#64748b]">{strand.minutes}p</span>
                </div>
                <div className="h-2 bg-[#f1f1f6] rounded-full overflow-hidden">
                  <div
                    className={`h-full ${strand.color} rounded-full`}
                    style={{ width: `${Math.min(100, pct)}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function PartPerformanceSection() {
  const { plan, loading } = usePlanContext();
  const navigate = useNavigate();
  if (loading || !plan?.partPerformance) return null;

  const partPerformance = plan.partPerformance;
  const weakQuestionTypes = Array.isArray(plan.weakQuestionTypes)
    ? plan.weakQuestionTypes
    : [];

  return (
    <section className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6366f1]">
            📊 Chẩn đoán chi tiết từng phần
          </div>
          <h2 className="text-xl font-black text-[#1e1b4b]" style={{ fontFamily: "Nunito, sans-serif" }}>
            Tiến độ mạnh / yếu theo Part & Dạng đề
          </h2>
        </div>
        <span className="text-[11px] font-bold text-[#64748b]">
          Bấm vào Part hoặc dạng yếu để lọc đề luyện ngay
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {SKILL_KEYS.map((skillKey) => {
          const meta = SKILL_META[skillKey];
          const parts = Array.isArray(partPerformance[skillKey])
            ? partPerformance[skillKey]
            : [];
          return (
            <div
              key={skillKey}
              className="rounded-2xl border-2 border-[#f1f1f6] bg-[#fafafc] p-3.5"
            >
              <div className="flex items-center gap-2 mb-2.5">
                <span className={`w-7 h-7 rounded-xl ${meta.color} text-white flex items-center justify-center text-sm`}>
                  {meta.icon}
                </span>
                <span className="font-extrabold text-sm text-[#1e1b4b]">
                  {meta.label} ({skillKey})
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {parts.map((part) => {
                  const st = PART_STATUS_STYLE[part.status] || PART_STATUS_STYLE.insufficient;
                  const metric =
                    part.status === "insufficient"
                      ? "Chưa đủ DL"
                      : part.accuracy != null
                        ? `${part.accuracy}% đúng`
                        : part.avgBand != null
                          ? `Band ${part.avgBand.toFixed(1)}`
                          : "—";
                  const params = new URLSearchParams({
                    skill: skillKey.toLowerCase(),
                  });
                  if (skillKey === "WRITING" || skillKey === "SPEAKING") {
                    params.set("questionType", part.key);
                    params.set("focusPart", String(part.partNumber));
                  }
                  return (
                    <button
                      key={`${skillKey}-${part.partNumber}`}
                      type="button"
                      onClick={() => navigate(`/test?${params.toString()}`)}
                      className={`text-left p-2.5 rounded-xl border transition-all hover:brightness-95 cursor-pointer ${st.pill}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-extrabold text-xs">{part.label}</span>
                        <span className="text-[10px] font-bold opacity-80">{st.label}</span>
                      </div>
                      <div className="text-[11px] font-bold mt-1">
                        {metric}
                        {part.totalAttempts > 0 && (
                          <span className="font-normal opacity-75">
                            {" "}· {part.totalAttempts} {skillKey === "READING" || skillKey === "LISTENING" ? "câu" : "bài"}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {weakQuestionTypes.length > 0 && (
        <div className="mt-4 pt-3.5 border-t border-[#f1f1f6]">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#b91c1c] mb-2">
            ⚠️ Dạng câu hỏi cần ưu tiên (Reading / Listening)
          </div>
          <div className="flex flex-wrap gap-2">
            {weakQuestionTypes.map((qt) => (
              <button
                key={`${qt.skill}-${qt.questionType}`}
                type="button"
                onClick={() =>
                  navigate(
                    `/test?skill=${qt.skill.toLowerCase()}&questionType=${encodeURIComponent(qt.questionType)}`
                  )
                }
                className="px-3 py-1.5 rounded-xl bg-[#fff1f2] border border-[#fda4af] text-[#be123c] text-xs font-extrabold hover:bg-[#ffe4e6] transition-all cursor-pointer"
              >
                {SKILL_META[qt.skill]?.icon} {formatQuestionTypeLabel(qt.questionType)} · {qt.accuracy}% ({qt.totalAttempts} câu) →
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function AIRecommendationsSection() {
  const { plan, loading } = usePlanContext();
  if (loading) return null;
  const items = Array.isArray(plan?.recommendations) && plan.recommendations.length > 0
    ? plan.recommendations
    : plan?.recommendation?.message
      ? [plan.recommendation.message]
      : [];
  if (items.length === 0) return null;
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#eef2ff] to-[#f3e8ff] border-2 border-[#a5b4fc] rounded-3xl p-5">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-[#6366f1] rounded-full opacity-20 blur-2xl" />
      <div className="relative">
        <div className="flex items-center gap-2 mb-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6366f1] to-[#a855f7] text-white shadow-[0_3px_0_#4338ca] flex items-center justify-center text-lg">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
              💡 Đề xuất cá nhân hóa
            </div>
            <h2 className="text-lg font-black text-[#1e1b4b]" style={{ fontFamily: "Nunito, sans-serif" }}>
              Gợi ý cho bạn
            </h2>
          </div>
        </div>
        <ul className="space-y-2">
          {items.slice(0, 4).map((rec, idx) => (
            <li
              key={idx}
              className="bg-white/80 backdrop-blur rounded-2xl p-3 border-2 border-white text-sm text-[#1e1b4b] flex items-start gap-2"
            >
              <span className="text-base flex-none">💡</span>
              <span className="flex-1">{typeof rec === "string" ? rec : rec.message || rec.text || JSON.stringify(rec)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// === CTA: promote the topic-based practice flow ===
// Sits next to AIRecommendationsSection so it surfaces the new
// /vocab-daily entry point to users following the study plan. Static
// recommendation — doesn't depend on plan context.
function TopicPracticeCTA() {
  const navigate = useNavigate();
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#fef3c7] to-[#fde68a] border-2 border-amber-300 rounded-3xl p-5">
      <div className="absolute -top-8 -right-8 w-32 h-32 bg-amber-400 rounded-full opacity-20 blur-2xl" />
      <div className="relative flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-[0_3px_0_#b45309] flex items-center justify-center text-2xl flex-none">
          🎯
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">
            Luyện tập mới
          </div>
          <h2 className="text-base font-black text-slate-800" style={{ fontFamily: "Nunito, sans-serif" }}>
            Luyện theo chủ đề · Crime, Cooking, Education...
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Flashcard · Trắc nghiệm · Điền từ · Cloze — theo từ vựng admin chọn
          </p>
        </div>
        <button
          onClick={() => navigate("/vocab-daily")}
          className="px-4 py-2.5 bg-amber-500 text-white rounded-2xl font-extrabold uppercase tracking-wide text-xs shadow-[0_3px_0_#b45309] active:translate-y-[1px] active:shadow-[0_2px_0_#b45309] transition-all flex-none"
        >
          Mở →
        </button>
      </div>
    </section>
  );
}

// === CTA: user needs to take a placement test first ===
// Shown when currentBand is null. After the user completes any test, BE
// computes avgBand from userTestResult → plan can be generated.
function PlacementTestCTA() {
  const navigate = useNavigate();
  return (
    <section className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-6 sm:p-7 text-center">
      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6366f1] mb-2">
        🚀 Bắt đầu lộ trình
      </div>
      <h2 className="text-2xl font-black text-[#1e1b4b] mb-2" style={{ fontFamily: "Nunito, sans-serif" }}>
        Làm 1 bài test để xác định trình độ
      </h2>
      <p className="text-sm text-[#64748b] mb-5 max-w-md mx-auto">
        Hệ thống cần điểm trung bình từ ít nhất 1 bài test để sinh lộ trình
        cá nhân hoá cho bạn. Hoàn thành bất kỳ bài test nào rồi quay lại đây.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => navigate("/startingPage")}
          className="bg-gradient-to-br from-[#6366f1] to-[#a855f7] text-white px-6 py-3 rounded-2xl font-extrabold uppercase tracking-wide text-sm shadow-[0_4px_0_#4338ca] active:translate-y-[2px] active:shadow-[0_2px_0_#4338ca] transition-all cursor-pointer"
        >
          🎯 Chọn kỹ năng đánh giá đầu vào
        </button>
        <button
          type="button"
          onClick={() => navigate(STUDY_ASSESSMENT_ROUTE)}
          className="bg-white text-[#4338ca] border-2 border-[#c7d2fe] px-5 py-3 rounded-2xl font-extrabold text-sm hover:bg-[#eef2ff] transition-all cursor-pointer"
        >
          Xem toàn bộ kho đề →
        </button>
      </div>
      <p className="text-[11px] text-[#94a3b8] mt-4">
        Sau khi nộp bài, trang này sẽ tự cập nhật.
      </p>
    </section>
  );
}

// === Create-plan form ===
// Shown when user has currentBand but hasn't generated plan yet (e.g. new
// target/exam date). Posts to /study-planner/calculate, then reloads.

const MONTHS_VI = [
  "Tháng 1", "Tháng 2", "Tháng 3", "Tháng 4",
  "Tháng 5", "Tháng 6", "Tháng 7", "Tháng 8",
  "Tháng 9", "Tháng 10", "Tháng 11", "Tháng 12",
];

function pad2(n) {
  return String(n).padStart(2, "0");
}

// Custom dd/mm/yyyy date picker — 3 styled dropdowns instead of native input.
// Always notifies parent with picked Date (validation happens in parent so UI stays honest).
function DatePickerVN({ value, onChange, minDate, maxYearsAhead = 2 }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const init = value || today;
  const [day, setDay] = useState(init.getDate());
  const [month, setMonth] = useState(init.getMonth() + 1); // 1-12
  const [year, setYear] = useState(init.getFullYear());
  const skipNextSync = useRef(true);

  const minYear = (minDate || today).getFullYear();
  const maxYear = minYear + maxYearsAhead;
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i);

  // Days in picked month/year (handles leap year).
  const daysInMonth = new Date(year, month, 0).getDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const safeDay = Math.min(day, daysInMonth);

  useEffect(() => {
    if (skipNextSync.current) {
      skipNextSync.current = false;
      return;
    }
    const picked = new Date(year, month - 1, safeDay);
    picked.setHours(0, 0, 0, 0);
    onChange(picked);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeDay, month, year]);

  const selectCls =
    "appearance-none bg-white text-[#1e1b4b] border-2 border-[#e6e6ed] rounded-2xl px-3 py-2.5 text-sm font-bold focus:border-[#6366f1] focus:outline-none cursor-pointer hover:border-[#a5b4fc] transition-colors";

  return (
    <div className="flex gap-2 items-center">
      <select
        aria-label="Ngày"
        className={`${selectCls} flex-1`}
        value={safeDay}
        onChange={(e) => setDay(Number(e.target.value))}
      >
        {days.map((d) => (
          <option key={d} value={d}>{pad2(d)}</option>
        ))}
      </select>
      <span className="text-[#94a3b8] font-bold">/</span>
      <select
        aria-label="Tháng"
        className={`${selectCls} flex-[1.4]`}
        value={month}
        onChange={(e) => setMonth(Number(e.target.value))}
      >
        {MONTHS_VI.map((label, i) => (
          <option key={i + 1} value={i + 1}>{label}</option>
        ))}
      </select>
      <span className="text-[#94a3b8] font-bold">/</span>
      <select
        aria-label="Năm"
        className={`${selectCls} flex-1`}
        value={year}
        onChange={(e) => setYear(Number(e.target.value))}
      >
        {years.map((y) => (
          <option key={y} value={y}>{y}</option>
        ))}
      </select>
    </div>
  );
}

function PlanCreateForm({ idUser, onCreated, currentBand, initial, isEdit = false, onCancel }) {
  const tomorrow = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(0, 0, 0, 0);
    return d;
  })();
  const inSixMonths = (() => {
    const d = new Date();
    d.setDate(d.getDate() + 180);
    d.setHours(0, 0, 0, 0);
    return d;
  })();

  // Pre-fill from existing plan/target if provided, else sensible defaults.
  const initialExam = (() => {
    if (initial?.daysUntilExam != null && initial.daysUntilExam > 0) {
      const d = new Date();
      d.setDate(d.getDate() + Math.min(initial.daysUntilExam, 730));
      d.setHours(0, 0, 0, 0);
      return d;
    }
    return inSixMonths;
  })();

  const defaultTarget =
    initial?.targetBand != null && Number(initial.targetBand) > 0
      ? Number(initial.targetBand)
      : Math.min(9.0, Math.max(6.5, Math.ceil(((currentBand ?? 5.0) + 1.0) * 2) / 2));

  const [targetBand, setTargetBand] = useState(defaultTarget);
  const [examDate, setExamDate] = useState(initialExam);
  const [studyMinutesPerDay, setStudyMinutesPerDay] = useState(
    initial?.dailyMinutes ?? 90,
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  // Compute days until exam from picked date (local midnight → midnight of exam date).
  const daysUntilExam = (() => {
    if (!examDate) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const exam = new Date(examDate);
    exam.setHours(0, 0, 0, 0);
    const diffMs = exam.getTime() - today.getTime();
    const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    return days;
  })();

  const examDateError =
    daysUntilExam == null || daysUntilExam < 1
      ? "Ngày thi phải sau hôm nay ít nhất 1 ngày"
      : daysUntilExam > 730
        ? "Ngày thi tối đa trong vòng 2 năm (730 ngày)"
        : null;

  const numericTarget = Number(targetBand);
  const targetError =
    !Number.isFinite(numericTarget) || numericTarget < 0.5 || numericTarget > 9
      ? "Target band phải từ 0.5 đến 9.0"
      : null;

  const numericMinutes = Number(studyMinutesPerDay);
  const minutesError =
    !Number.isFinite(numericMinutes) || numericMinutes < 60 || numericMinutes > 240
      ? "Thời lượng học mỗi ngày phải từ 60 đến 240 phút"
      : null;

  const canSubmit = !submitting && !examDateError && !targetError && !minutesError;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!idUser || !canSubmit) return;
    setError(null);
    setSubmitting(true);
    try {
      await calculateStudyPlanAPI({
        currentBand: currentBand != null ? Number(currentBand) : null,
        targetBand: numericTarget,
        daysUntilExam,
        studyMinutesPerDay: numericMinutes,
      });
      message.success(isEdit ? "Đã cập nhật lộ trình học!" : "Đã tạo lộ trình học cá nhân hóa!");
      onCreated?.();
    } catch (err) {
      console.error("Failed to save study plan:", err);
      const apiMsg = err?.response?.data?.message;
      const text = Array.isArray(apiMsg)
        ? apiMsg.join(", ")
        : apiMsg || err?.message || "Không thể lưu lộ trình. Vui lòng thử lại.";
      setError(text);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-white text-[#1e1b4b] [color-scheme:light] rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-6 sm:p-7">
      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#6366f1] mb-2">
        {isEdit ? "✏️ Tinh chỉnh" : "🚀 Bắt đầu lộ trình"}
      </div>
      <h2 className="text-2xl font-black text-[#1e1b4b] mb-1" style={{ fontFamily: "Nunito, sans-serif" }}>
        {isEdit ? "Điều chỉnh lộ trình" : "Tạo lộ trình của bạn"}
      </h2>
      <p className="text-sm text-[#64748b] mb-5">
        Band hiện tại của bạn:{" "}
        <strong className="text-[#4338ca]">
          {currentBand != null ? Number(currentBand).toFixed(1) : "—"}
        </strong>
        . Nhập 3 thông số dưới đây để hệ thống sinh lộ trình cá nhân hoá.
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-extrabold text-[#1e1b4b] mb-1.5">
            🎯 Target band (0.5–9.0)
          </label>
          <input
            type="number"
            min={0.5}
            max={9}
            step={0.5}
            value={targetBand}
            onChange={(e) => setTargetBand(e.target.value)}
            className="w-full bg-white text-[#1e1b4b] font-bold border-2 border-[#e6e6ed] rounded-2xl px-4 py-2.5 text-sm focus:border-[#6366f1] focus:outline-none"
            required
          />
          {targetError && (
            <p className="text-[11px] text-amber-600 mt-1.5">⚠️ {targetError}</p>
          )}
        </div>
        <div>
          <label className="block text-xs font-extrabold text-[#1e1b4b] mb-1.5">
            📅 Dự kiến ngày thi (tối đa 2 năm)
          </label>
          <DatePickerVN value={examDate} onChange={setExamDate} minDate={tomorrow} maxYearsAhead={2} />
          {!examDateError ? (
            <p className="text-[11px] text-[#64748b] mt-1.5">
              Còn <strong className="text-[#6366f1]">{daysUntilExam}</strong> ngày đến kỳ thi
            </p>
          ) : (
            <p className="text-[11px] text-amber-600 mt-1.5">
              ⚠️ {examDateError}
            </p>
          )}
        </div>
        <div>
          <label className="block text-xs font-extrabold text-[#1e1b4b] mb-1.5">
            ⏱ Phút học mỗi ngày (60–240)
          </label>
          <input
            type="number"
            min={60}
            max={240}
            step={15}
            value={studyMinutesPerDay}
            onChange={(e) => setStudyMinutesPerDay(e.target.value)}
            className="w-full bg-white text-[#1e1b4b] font-bold border-2 border-[#e6e6ed] rounded-2xl px-4 py-2.5 text-sm focus:border-[#6366f1] focus:outline-none"
            required
          />
          {minutesError && (
            <p className="text-[11px] text-amber-600 mt-1.5">⚠️ {minutesError}</p>
          )}
        </div>
        {error && (
          <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            {error}
          </p>
        )}
        <div className="flex gap-2">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 bg-[#f1f1f6] text-[#1e1b4b] py-3 rounded-2xl font-extrabold uppercase tracking-wide text-sm border-2 border-[#e6e6ed] hover:bg-[#e6e6ed] transition-all cursor-pointer"
            >
              Hủy
            </button>
          )}
          <button
            type="submit"
            disabled={!canSubmit}
            className="flex-1 bg-gradient-to-br from-[#6366f1] to-[#a855f7] text-white py-3 rounded-2xl font-extrabold uppercase tracking-wide text-sm shadow-[0_4px_0_#4338ca] active:translate-y-[2px] active:shadow-[0_2px_0_#4338ca] transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {submitting ? "Đang lưu…" : isEdit ? "💾 Lưu thay đổi" : "🚀 Tạo lộ trình"}
          </button>
        </div>
      </form>
    </section>
  );
}

const StudyPlanner = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const idUser = user?.idUser;
  const [completionMap, setCompletionMap] = useState({});
  const [showCelebration, setShowCelebration] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [completionError, setCompletionError] = useState(null);
  const toggleInFlight = useRef(false);

  // dailyTasks cần cho StatsRowSection + ProgressBarSection + SkillsBreakdown + DailyTasksSection.
  // Tách riêng 1 hook load full plan (KHÔNG cache qua parent state — mỗi sub-component đã tự cache).
  // Nhưng để tránh 8 hook gọi song song, parent load 1 lần + share qua props.
  const { plan: parentPlan, loading: parentLoading, error: planError, reload: reloadPlan } = useStudyPlan(idUser);
  const dailyTasks = useMemo(() => parentPlan?.dailyTasks ?? [], [parentPlan?.dailyTasks]);

  // Fetch daily completion (không cache, ~50ms). Share xuống các section.
  const refetchCompletion = async () => {
    if (!idUser) return;
    try {
      const completion = await getDailyCompletionAPI(idUser);
      if (completion?.tasks) setCompletionMap(completion.tasks);
    } catch {
      // Non-fatal: keep previous completionMap
    }
  };
  useEffect(() => {
    refetchCompletion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idUser]);

  // Listen for test-submitted → refetch completion AND plan (currentBand may
  // become available after the first test, unlocking PlanCreateForm).
  useEffect(() => {
    const onTestSubmitted = () => {
      refetchCompletion();
      reloadPlan();
    };
    window.addEventListener("test-submitted", onTestSubmitted);
    return () => window.removeEventListener("test-submitted", onTestSubmitted);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idUser]);

  const isRestDay = parentPlan?.weeklyPlan?.some(
    (day) => day.isRestDay && day.date === getStudyDateKey(),
  );

  const handleToggle = async (taskId) => {
    const task = dailyTasks.find((item) => item.id === taskId);
    if (!task || toggleInFlight.current) return;
    toggleInFlight.current = true;
    setToggling(true);
    setCompletionError(null);

    try {
      const completed = !isStudyTaskCompleted(task, completionMap);
      const result = await completeTaskAPI(taskId, completed, task.type);
      const updated = { ...completionMap, [task.type]: result };
      setCompletionMap(updated);
      await Promise.all([refetchCompletion(), reloadPlan()]);
      if (result.completed && dailyTasks.every((item) => isStudyTaskCompleted(item, updated))) {
        setShowCelebration(true);
      }
    } catch (error) {
      setCompletionError("Không thể cập nhật nhiệm vụ. Vui lòng thử lại.");
      console.error("Failed to complete task:", error);
    } finally {
      toggleInFlight.current = false;
      setToggling(false);
    }
  };

  const handleTaskClick = (task) => {
    const route = buildStudyTaskRoute(task);
    if (!route) return;
    const navState = {
      plannerTaskType: task.type,
      plannerTaskId: task.id,
      idTopic: task.routeParams?.idTopic || null,
      idTestResult: task.routeParams?.idTestResult || null,
      fromPlanner: true,
    };
    if (typeof sessionStorage !== "undefined") {
      try {
        if (route.startsWith("/vocab-daily/topic/")) {
          sessionStorage.setItem(
            "planner_active_topic_task",
            JSON.stringify({ ...navState, dateKey: getStudyDateKey() }),
          );
        } else if (route.startsWith("/test/review/")) {
          sessionStorage.setItem(
            "planner_active_review_task",
            JSON.stringify({ ...navState, dateKey: getStudyDateKey() }),
          );
        }
      } catch {
        // ignore storage quota errors
      }
    }
    navigate(route, { state: navState });
  };

  return (
    <div className="min-h-screen w-full bg-[#fafafc]">
      <PlanContext.Provider value={{ plan: parentPlan, loading: parentLoading, completionMap }}>
        <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-5">
          <PlanHeroSection onEdit={() => setShowEditForm((v) => !v)} />
          <MissingSkillsAlert idUser={idUser} />

          {/* API fetch failed — surface clear error & retry instead of blank page. */}
          {!parentLoading && planError && !parentPlan && (
            <section className="bg-white rounded-3xl border-2 border-[#fecaca] shadow-[0_3px_0_#fecaca] p-6 text-center space-y-3">
              <div className="text-4xl">⚠️</div>
              <h2 className="text-lg font-black text-[#991b1b]" style={{ fontFamily: "Nunito, sans-serif" }}>
                Không thể tải lộ trình học
              </h2>
              <p className="text-sm text-[#64748b]">{planError}</p>
              <button
                type="button"
                onClick={reloadPlan}
                className="px-5 py-2.5 rounded-2xl bg-[#6366f1] text-white font-extrabold text-xs uppercase tracking-wide shadow-[0_3px_0_#4338ca] hover:brightness-110 cursor-pointer"
              >
                ↻ Thử lại
              </button>
            </section>
          )}

          {/* User has no current band yet → must take a placement test first. */}
          {!parentLoading && parentPlan?.currentBand === null && (
            <PlacementTestCTA />
          )}

          {/* Inline edit form — toggled by hero "Tinh chỉnh" button. */}
          {showEditForm && parentPlan && parentPlan.currentBand != null && (
            <PlanCreateForm
              idUser={idUser}
              currentBand={parentPlan.currentBand}
              isEdit={true}
              onCreated={() => {
                setShowEditForm(false);
                reloadPlan();
              }}
              onCancel={() => setShowEditForm(false)}
              initial={{
                targetBand: parentPlan.targetBand,
                daysUntilExam: parentPlan.daysUntilExam,
                dailyMinutes: parentPlan.dailyMinutes,
              }}
            />
          )}

          {/* User has current band but no plan yet → show form to set target/exam/minutes. */}
          {!parentLoading && !showEditForm && needsStudyPlan(parentPlan) && (
            <PlanCreateForm
              idUser={idUser}
              currentBand={parentPlan.currentBand}
              isEdit={false}
              initial={{
                targetBand: parentPlan.targetBand,
                daysUntilExam: parentPlan.daysUntilExam,
                dailyMinutes: parentPlan.dailyMinutes,
              }}
              onCreated={reloadPlan}
            />
          )}

          {/* Only show detailed plan sections once a study plan has been generated */}
          {parentLoading ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[0, 1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-24 rounded-3xl" />
                ))}
              </div>
              <Skeleton className="h-24 rounded-3xl" />
            </>
          ) : parentPlan?.currentBand != null && !needsStudyPlan(parentPlan) ? (
            <>
              <PacingBannerSection />
              <StatsRowSection
                dailyTasks={dailyTasks}
                completionMap={completionMap}
                isRestDay={isRestDay}
                weeklyPlan={parentPlan.weeklyPlan}
              />
              <ProgressBarSection
                dailyTasks={dailyTasks}
                completionMap={completionMap}
                isRestDay={isRestDay}
                weeklyPlan={parentPlan.weeklyPlan}
              />

              {completionError && <p role="alert" className="text-xs font-bold text-red-600">{completionError}</p>}
              <DailyTasksSection
                dailyTasks={dailyTasks}
                completionMap={completionMap}
                onToggle={handleToggle}
                onClick={handleTaskClick}
                isRestDay={isRestDay}
                toggling={toggling}
                sm2Queue={parentPlan.personalization?.sm2Queue}
              />

              <WeeklyPreviewSection onTaskClick={handleTaskClick} />
              <PersonalizationInsightsSection />
              <StageCardSection />
              <SkillsBreakdownSection
                dailyTasks={dailyTasks}
                completionMap={completionMap}
                isRestDay={isRestDay}
                weeklyPlan={parentPlan.weeklyPlan}
              />
              <PartPerformanceSection />
              <StrandBalanceSection />
              <AIRecommendationsSection />
              <TopicPracticeCTA />
            </>
          ) : null}

          {/* Bottom tip — dynamic from personalization profile */}
          <section className="bg-[#eef2ff] border-2 border-[#a5b4fc] rounded-3xl p-4 flex gap-3">
            <div className="text-2xl flex-none">🦉</div>
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca] mb-0.5">
                Mẹo từ Owl
              </div>
              <div className="text-xs text-[#1e1b4b] leading-relaxed font-bold">
                {parentPlan?.personalization?.owlTip ||
                  "Hoàn thành task đầu tiên trong ngày để tạo đà. 25 phút tập trung hiệu quả hơn 2 giờ mơ màng."}
              </div>
            </div>
          </section>
        </main>
      </PlanContext.Provider>

      {/* === Celebration Modal === */}
      {showCelebration && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowCelebration(false)}
        >
          <Motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl p-8 max-w-sm w-full text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative w-20 h-20 mx-auto mb-4 rounded-3xl bg-gradient-to-br from-[#fb7185] via-[#f59e0b] to-[#fbbf24] shadow-[0_5px_0_#b45309] flex items-center justify-center text-5xl">
              🎉
            </div>
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#f59e0b] mb-1">
              Hoàn thành xuất sắc
            </div>
            <h2 className="text-2xl font-black text-[#1e1b4b] mb-2" style={{ fontFamily: "Nunito, sans-serif" }}>
              Tuyệt vời!
            </h2>
            <p className="text-sm text-[#64748b] mb-6">
              Bạn đã hoàn thành {dailyTasks.length} task hôm nay. Hãy giữ vững phong độ nhé!
            </p>
            <button
              onClick={() => setShowCelebration(false)}
              className="w-full py-3 rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#a855f7] text-white font-extrabold uppercase tracking-wide text-sm shadow-[0_4px_0_#4338ca] active:translate-y-[2px] active:shadow-[0_2px_0_#4338ca] transition-all flex items-center justify-center gap-2"
            >
              <Flame className="w-4 h-4" /> Tiếp tục phát huy
            </button>
          </Motion.div>
        </div>
      )}
    </div>
  );
};

export default StudyPlanner;