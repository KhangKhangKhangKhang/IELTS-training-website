import React from "react";
import {
  AudioWaveform,
  Award,
  BookA,
  BookOpenText,
  CheckCircle2,
  ClipboardList,
  FileText,
  GitMerge,
  GraduationCap,
  Headphones,
  Mic,
  PenLine,
  ShieldCheck,
  Sparkles,
  SpellCheck2,
  Target,
  TrendingUp,
  Zap,
} from "lucide-react";

/**
 * Crisp geometric brand mark (replaces generic book/shield emojis in topbars).
 */
export function BrandMark({ role = "student", className = "w-5 h-5" }) {
  if (role === "admin") {
    return <ShieldCheck className={className} strokeWidth={2.3} />;
  }
  if (role === "teacher") {
    return <GraduationCap className={className} strokeWidth={2.3} />;
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4 17.5L12 4.5L20 17.5H15.8L12 11.2L8.2 17.5H4Z"
        fill="currentColor"
      />
      <rect x="8.5" y="18.2" width="7" height="2.4" rx="1.2" fill="currentColor" opacity="0.85" />
    </svg>
  );
}

const SKILL_ICON_MAP = {
  READING: {
    Icon: BookOpenText,
    label: "Reading",
    bg: "bg-indigo-600",
    soft: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  LISTENING: {
    Icon: Headphones,
    label: "Listening",
    bg: "bg-sky-600",
    soft: "bg-sky-50 text-sky-700 border-sky-200",
  },
  WRITING: {
    Icon: PenLine,
    label: "Writing",
    bg: "bg-rose-600",
    soft: "bg-rose-50 text-rose-700 border-rose-200",
  },
  SPEAKING: {
    Icon: Mic,
    label: "Speaking",
    bg: "bg-violet-600",
    soft: "bg-violet-50 text-violet-700 border-violet-200",
  },
};

export function SkillIconBadge({ skill = "READING", size = "md", variant = "solid" }) {
  const key = String(skill || "READING").toUpperCase();
  const cfg = SKILL_ICON_MAP[key] || SKILL_ICON_MAP.READING;
  const { Icon } = cfg;
  const sizes = {
    sm: { box: "w-7 h-7 rounded-xl", icon: "w-3.5 h-3.5" },
    md: { box: "w-10 h-10 rounded-2xl", icon: "w-5 h-5" },
    lg: { box: "w-12 h-12 rounded-2xl", icon: "w-6 h-6" },
  };
  const sz = sizes[size] || sizes.md;
  const tone =
    variant === "soft"
      ? `${cfg.soft} border`
      : `${cfg.bg} text-white shadow-[0_2px_0_rgba(15,23,42,0.18)]`;

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 ${sz.box} ${tone}`}
      aria-hidden="true"
    >
      <Icon className={sz.icon} strokeWidth={2.2} />
    </span>
  );
}

export function SkillGlyph({ skill = "READING", className = "w-3.5 h-3.5" }) {
  const key = String(skill || "READING").toUpperCase();
  const cfg = SKILL_ICON_MAP[key] || SKILL_ICON_MAP.READING;
  const { Icon } = cfg;
  return <Icon className={className} strokeWidth={2.2} aria-hidden="true" />;
}

const CRITERIA_ICON_MAP = {
  ta: Target,
  tr: Target,
  taskAchievement: Target,
  taskResponse: Target,
  cc: GitMerge,
  coherenceCohesion: GitMerge,
  lr: BookA,
  lexicalResource: BookA,
  gra: SpellCheck2,
  grammaticalRange: SpellCheck2,
  fc: AudioWaveform,
  fluencyCoherence: AudioWaveform,
  pr: Mic,
  pronunciation: Mic,
};

export function CriteriaIconBadge({ criteriaKey, className = "w-4 h-4" }) {
  const Icon = CRITERIA_ICON_MAP[criteriaKey] || Award;
  return (
    <span className="inline-flex items-center justify-center w-7 h-7 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 shrink-0">
      <Icon className={className} strokeWidth={2.2} />
    </span>
  );
}

export {
  Award,
  CheckCircle2,
  ClipboardList,
  FileText,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
};
