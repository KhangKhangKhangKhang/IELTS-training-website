import { examDurationSeconds } from "./examAttempt.js";

export const ONBOARDING_DISMISS_PREFIX = "aielts:onboarding:dismissed:";
export const TOUR_SEEN_PREFIX = "aielts:tour:seen:";

export const SKILL_ORDER = ["READING", "LISTENING", "WRITING", "SPEAKING"];
export const ACCURACY_BY_ASSESSED_COUNT = [0, 40, 65, 85, 100];

export const SKILL_FALLBACK_MINUTES = {
  READING: 60,
  LISTENING: 30,
  WRITING: 60,
  SPEAKING: 15,
};

export const ONBOARDING_SKILL_META = {
  READING: {
    label: "Reading",
    viLabel: "Đọc hiểu",
    icon: "📖",
    bg: "bg-[#6366f1]",
    softBg: "bg-[#eef2ff]",
    text: "text-[#4338ca]",
    border: "border-[#c7d2fe]",
    hoverBorder: "hover:border-[#6366f1]",
    shadow: "shadow-[0_3px_0_#4338ca]",
    hint: "Chấm tự động tức thì · Khuyên bắt đầu",
  },
  LISTENING: {
    label: "Listening",
    viLabel: "Nghe hiểu",
    icon: "🎧",
    bg: "bg-[#06b6d4]",
    softBg: "bg-[#ecfeff]",
    text: "text-[#0e7490]",
    border: "border-[#a5f3fc]",
    hoverBorder: "hover:border-[#06b6d4]",
    shadow: "shadow-[0_3px_0_#0e7490]",
    hint: "Chấm tức thì · Có audio chuẩn",
  },
  WRITING: {
    label: "Writing",
    viLabel: "Viết luận",
    icon: "✍️",
    bg: "bg-[#fb7185]",
    softBg: "bg-[#fff1f2]",
    text: "text-[#be123c]",
    border: "border-[#fecdd3]",
    hoverBorder: "hover:border-[#fb7185]",
    shadow: "shadow-[0_3px_0_#be123c]",
    hint: "AI Local GPU chấm 4 tiêu chí IELTS",
  },
  SPEAKING: {
    label: "Speaking",
    viLabel: "Giao tiếp",
    icon: "🎤",
    bg: "bg-[#a855f7]",
    softBg: "bg-[#faf5ff]",
    text: "text-[#7e22ce]",
    border: "border-[#e9d5ff]",
    hoverBorder: "hover:border-[#a855f7]",
    shadow: "shadow-[0_3px_0_#7e22ce]",
    hint: "Phân tích phát âm Acoustic + LLM",
  },
};

export function getRoleHomePath(role) {
  if (role === "ADMIN") return "/admin/dashboard";
  if (role === "GIAOVIEN") return "/teacher/homepage";
  return "/homepage";
}

function resolveStorage(storage) {
  if (storage) return storage;
  if (typeof window !== "undefined" && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

function readFlag(key, storage) {
  const store = resolveStorage(storage);
  if (!store) return false;
  try {
    return store.getItem(key) === "true";
  } catch {
    return false;
  }
}

function writeFlag(key, value, storage) {
  const store = resolveStorage(storage);
  if (!store) return;
  try {
    if (value) store.setItem(key, "true");
    else store.removeItem(key);
  } catch {
    /* ignore storage quota or privacy-mode errors */
  }
}

export function isOnboardingDismissed(idUser, storage) {
  if (!idUser) return false;
  return readFlag(`${ONBOARDING_DISMISS_PREFIX}${idUser}`, storage);
}

export function dismissOnboarding(idUser, storage) {
  if (!idUser) return;
  writeFlag(`${ONBOARDING_DISMISS_PREFIX}${idUser}`, true, storage);
}

export function isTourCompleted(idUser, storage) {
  if (!idUser) return false;
  return readFlag(`${TOUR_SEEN_PREFIX}${idUser}`, storage);
}

export function markTourCompleted(idUser, storage) {
  if (!idUser) return;
  writeFlag(`${TOUR_SEEN_PREFIX}${idUser}`, true, storage);
}

export function getAssessmentProgress(skillStatus) {
  const source = skillStatus?.data ?? skillStatus ?? {};
  const skills = {};
  const missingSkills = [];
  let assessedCount = 0;

  for (const skill of SKILL_ORDER) {
    const entry = source?.[skill];
    const rawBand =
      entry && typeof entry === "object" ? entry.band : entry;
    const band =
      rawBand !== null &&
      rawBand !== undefined &&
      rawBand !== "" &&
      Number.isFinite(Number(rawBand)) &&
      Number(rawBand) >= 0
        ? Number(rawBand)
        : null;
    const assessed = band !== null;
    if (assessed) {
      assessedCount += 1;
    } else {
      missingSkills.push(skill);
    }
    skills[skill] = {
      assessed,
      band,
      lastAssessed: entry?.lastAssessed ?? null,
    };
  }

  const accuracyPercent =
    ACCURACY_BY_ASSESSED_COUNT[Math.min(assessedCount, SKILL_ORDER.length)] ?? 0;

  return {
    assessedCount,
    totalSkills: SKILL_ORDER.length,
    accuracyPercent,
    hasAnyAssessment: assessedCount > 0,
    isFullyAssessed: assessedCount === SKILL_ORDER.length,
    skills,
    missingSkills,
    nextRecommendedSkill: missingSkills[0] ?? "READING",
  };
}

export function hasCompletedAnyAssessment(skillStatus) {
  return getAssessmentProgress(skillStatus).hasAnyAssessment;
}

export function shouldAutoLaunchOnboarding({ user, skillStatus, storage }) {
  if (!user || user.role !== "USER" || !user.idUser) return false;
  if (isOnboardingDismissed(user.idUser, storage)) return false;
  return !hasCompletedAnyAssessment(skillStatus);
}

export function shouldAutoLaunchTour({ user, storage }) {
  if (!user || user.role !== "USER" || !user.idUser) return false;
  return !isTourCompleted(user.idUser, storage);
}

const STANDARD_TITLE_RE = /\b(ielts|mock\s*test|cambridge|academic|general)\b/i;
const JUNK_TITLE_RE = /(^\s*\d+\s*$|bug|save-race|reconcile|test tạo đề|verification)/i;

function scoreStarterTest(test) {
  const title = String(test?.title ?? "").trim();
  let score = 0;

  if (!title) score -= 50;
  if (STANDARD_TITLE_RE.test(title)) score += 100;
  if (JUNK_TITLE_RE.test(title)) score -= 100;
  if (/mock\s*test\s*1\b/i.test(title)) score += 25;
  if (Number(test?.numberQuestion) > 0) score += 10;
  if (test?.level === "Mid" || test?.level === "Low") score += 5;

  return score;
}

export function pickStarterTestsBySkill(tests) {
  const list = Array.isArray(tests) ? tests : [];
  const bySkill = {
    READING: null,
    LISTENING: null,
    WRITING: null,
    SPEAKING: null,
  };

  for (const skill of SKILL_ORDER) {
    const candidates = list.filter(
      (t) => String(t?.testType ?? "").toUpperCase() === skill && t?.idTest,
    );
    if (candidates.length === 0) continue;

    candidates.sort((a, b) => scoreStarterTest(b) - scoreStarterTest(a));
    const best = candidates[0];
    const fallbackMinutes = SKILL_FALLBACK_MINUTES[skill] ?? 30;
    const durationMinutes = Math.max(
      1,
      Math.round(examDurationSeconds(best, fallbackMinutes) / 60),
    );

    bySkill[skill] = {
      idTest: best.idTest,
      title: best.title,
      testType: skill,
      level: best.level ?? "Mid",
      numberQuestion: Number(best.numberQuestion) || 0,
      durationMinutes,
    };
  }

  return bySkill;
}
