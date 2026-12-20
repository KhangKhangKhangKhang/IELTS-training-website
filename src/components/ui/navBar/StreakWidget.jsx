import React, { useEffect, useState, useRef } from "react";
import { Flame, Trophy, CalendarDays, X, Zap, Star } from "lucide-react";
import { getStreakAPI, userProfileAPI } from "@/services/apiUser";
import { useAuth } from "@/context/authContext";

const LEVEL_CONFIG = {
  Low: {
    color: "text-slate-700",
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    bar: "from-slate-400 to-slate-500",
    label: "Khởi đầu",
  },
  Mid: {
    color: "text-indigo-700",
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    bar: "from-indigo-500 to-blue-500",
    label: "Trung cấp",
  },
  High: {
    color: "text-purple-700",
    badge: "bg-purple-50 text-purple-700 border-purple-200",
    bar: "from-purple-500 to-indigo-500",
    label: "Cao cấp",
  },
  Great: {
    color: "text-amber-700",
    badge: "bg-amber-50 text-amber-700 border-amber-200",
    bar: "from-amber-400 to-orange-500",
    label: "Xuất sắc",
  },
};

const StreakWidget = ({ showXp = true }) => {
  const [streakData, setStreakData] = useState({
    currentStreak: 0,
    longestStreak: 0,
    isActive: false,
    loading: true,
  });
  const [xpData, setXpData] = useState({
    xp: 0,
    xpToNext: 100,
    level: "Low",
  });
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const { user } = useAuth();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleEsc = (event) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEsc);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [isOpen]);

  const fetchStats = async () => {
    if (!user?.idUser) {
      setStreakData((prev) => ({ ...prev, loading: false }));
      return;
    }

    try {
      const [streakRes, profileRes] = await Promise.allSettled([
        getStreakAPI(user.idUser),
        showXp ? userProfileAPI(user.idUser) : Promise.resolve(null),
      ]);

      if (streakRes.status === "fulfilled" && streakRes.value?.data) {
        const { lastStudiedAt, currentStreak, longestStreak } = streakRes.value.data;
        const lastStudyDate = lastStudiedAt
          ? new Date(lastStudiedAt).toDateString()
          : "";
        const today = new Date().toDateString();
        setStreakData({
          currentStreak: currentStreak || 0,
          longestStreak: longestStreak || 0,
          isActive: lastStudyDate === today,
          loading: false,
        });
      } else {
        setStreakData((prev) => ({ ...prev, loading: false }));
      }

      if (profileRes.status === "fulfilled" && profileRes.value?.data) {
        const { xp, xpToNext, level } = profileRes.value.data;
        setXpData({
          xp: xp || 0,
          xpToNext: xpToNext || 100,
          level: level || "Low",
        });
      }
    } catch (error) {
      console.error("Failed to fetch streak/XP:", error);
      setStreakData((prev) => ({ ...prev, loading: false }));
    }
  };

  useEffect(() => {
    fetchStats();

    const handleUpdate = () => {
      fetchStats();
    };

    window.addEventListener("streak-update", handleUpdate);
    window.addEventListener("xp-update", handleUpdate);

    return () => {
      window.removeEventListener("streak-update", handleUpdate);
      window.removeEventListener("xp-update", handleUpdate);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.idUser, showXp]);

  if (streakData.loading) {
    return (
      <div className="animate-pulse bg-slate-200/80 h-10 w-16 rounded-xl border border-slate-200" />
    );
  }

  if (!user) return null;

  const xpPercentage = Math.min(
    100,
    Math.max(0, Math.round((xpData.xp / Math.max(1, xpData.xpToNext)) * 100))
  );
  const remainingXp = Math.max(0, xpData.xpToNext - xpData.xp);
  const currentLevel = LEVEL_CONFIG[xpData.level] || LEVEL_CONFIG.Low;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Compact single pill on navbar (Streak + XP inside dropdown) */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-label="Chuỗi ngày học và kinh nghiệm"
        aria-expanded={isOpen}
        title={`Chuỗi ${streakData.currentStreak} ngày${showXp ? ` · ${xpData.xp} XP (${currentLevel.label})` : ""}`}
        className={`flex items-center gap-1.5 h-10 px-3 rounded-xl border-2 font-extrabold text-sm transition-all duration-150 ${
          streakData.isActive
            ? "bg-orange-50 border-orange-300 text-orange-600 shadow-[0_2px_0_#fdba74] hover:bg-orange-100/80"
            : "bg-white border-slate-200 text-slate-600 shadow-[0_2px_0_#e2e8f0] hover:border-orange-300 hover:text-orange-600"
        }`}
      >
        <div className="relative flex items-center">
          <Flame
            className={`h-4 w-4 transition-transform ${
              streakData.isActive
                ? "fill-orange-500 text-orange-600"
                : "text-slate-400"
            }`}
          />
          {streakData.isActive && (
            <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500" />
            </span>
          )}
        </div>
        <span>{streakData.currentStreak}</span>
      </button>

      {/* Unified Dropdown: Streak + Kinh nghiệm & Cấp độ */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2.5 w-80 bg-white border-2 border-[#e6e6ed] rounded-3xl shadow-[0_10px_30px_rgba(30,27,75,0.14)] overflow-hidden z-[60] animate-in fade-in zoom-in-95 duration-150 origin-top-right">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#eef2ff] via-white to-[#fff7ed] px-4 py-3 border-b-2 border-[#e6e6ed] flex justify-between items-center">
            <h3 className="text-[#1e1b4b] font-extrabold text-sm flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[#6366f1]" />
              Thành tích & Cấp độ
            </h3>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Đóng"
              className="h-7 w-7 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-4 space-y-3">
            {/* Streak 2-col summary */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-2xl bg-orange-50/70 border-2 border-orange-200/80">
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-orange-600 mb-1">
                  <Flame className="h-3.5 w-3.5 fill-orange-500 text-orange-600" />
                  Chuỗi hiện tại
                </div>
                <div className="text-xl font-black text-[#1e1b4b]">
                  {streakData.currentStreak}{" "}
                  <span className="text-xs font-bold text-slate-500">ngày</span>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-amber-50/70 border-2 border-amber-200/80">
                <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-700 mb-1">
                  <Trophy className="h-3.5 w-3.5 text-amber-500" />
                  Kỷ lục
                </div>
                <div className="text-xl font-black text-[#1e1b4b]">
                  {streakData.longestStreak}{" "}
                  <span className="text-xs font-bold text-slate-500">ngày</span>
                </div>
              </div>
            </div>

            {/* XP & Level block (merged inside Streak dropdown) */}
            {showXp && (
              <div className="p-3.5 rounded-2xl bg-[#f8fafc] border-2 border-[#e6e6ed] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                      <Zap className="h-4 w-4 fill-amber-500 text-amber-500" />
                    </div>
                    <div>
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                        Kinh nghiệm & Cấp độ
                      </div>
                      <div className={`text-sm font-black ${currentLevel.color} flex items-center gap-1`}>
                        <Star className="h-3.5 w-3.5 fill-current" />
                        {currentLevel.label}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-lg border text-[11px] font-extrabold ${currentLevel.badge}`}
                  >
                    {xpData.xp} / {xpData.xpToNext} XP
                  </span>
                </div>

                <div className="w-full h-2.5 bg-slate-200/80 rounded-full overflow-hidden">
                  <div
                    className={`h-full bg-gradient-to-r ${currentLevel.bar} transition-all duration-500 rounded-full`}
                    style={{ width: `${xpPercentage}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                  <span>Tiến độ lên cấp: {xpPercentage}%</span>
                  <span>Còn {remainingXp} XP</span>
                </div>
              </div>
            )}

            {/* Status message */}
            <div
              className={`text-center text-xs font-bold py-2 px-3 rounded-xl border ${
                streakData.isActive
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-indigo-50/70 border-indigo-200/70 text-indigo-700"
              }`}
            >
              {streakData.isActive
                ? "Tuyệt vời! Bạn đã giữ lửa hôm nay. 🎉"
                : "Hoàn thành 1 bài học hôm nay để giữ chuỗi & nhận XP! 🔥"}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StreakWidget;
