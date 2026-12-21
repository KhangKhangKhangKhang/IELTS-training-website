import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';

export type Skill = 'all' | 'reading' | 'listening' | 'writing' | 'speaking';
export type Diff = 'all' | 'easy' | 'medium' | 'hard' | 'veryHard';

export interface DiscoveryPartSummary {
  partNumber: number;
  questionTypes: string[];
  totalQuestions: number;
}

export interface DiscoveryTestItem {
  id: string;
  title: string;
  img: string | null;
  skill: Exclude<Skill, 'all'>;
  difficulty: Exclude<Diff, 'all'>;
  duration: number; // seconds per API, formatted to "phút" downstream
  questions: number;
  attempts: number;
  avgBand: number | null;
  bestBand: number | null;
  lastFinishedAt: string | null; // ISO
  isNew?: boolean;
  questionTypes?: string[];
  questionTypeCounts?: Record<string, number>;
  partSummary?: DiscoveryPartSummary[];
}

export interface DiscoveryCounts {
  all: number;
  reading: number;
  listening: number;
  writing: number;
  speaking: number;
}

export interface UserStatsByTest {
  [idTest: string]: { maxBand: number; lastFinishedAt: string | null };
}

export interface IELTSTestDiscoveryScreenProps {
  tests: DiscoveryTestItem[];
  counts: DiscoveryCounts;
  userStatsById?: UserStatsByTest;
  statsLoading?: boolean;
  skill: Skill;
  setSkill: (s: Skill) => void;
  diff: Diff;
  setDiff: (d: Diff) => void;
  focusPart?: string;
  onClearFocusPart?: () => void;
  highlightedTestId?: string;
  questionType?: string;
  setQuestionType?: (q: string) => void;
  search: string;
  setSearch: (s: string) => void;
  view: 'grid' | 'list';
  setView: (v: 'grid' | 'list') => void;
  onStartTest: (t: DiscoveryTestItem) => void;
  onOpenHistory?: () => void;
}

const QUESTION_TYPE_LABELS: Record<string, string> = {
  MULTIPLE_CHOICE: 'Multiple Choice',
  TRUE_FALSE_NOT_GIVEN: 'True / False / Not Given',
  YES_NO_NOT_GIVEN: 'Yes / No / Not Given',
  MATCHING_HEADING: 'Matching Headings',
  MATCHING_INFORMATION: 'Matching Information',
  MATCHING_FEATURES: 'Matching Features',
  MATCHING_SENTENCE_ENDINGS: 'Matching Sentence Endings',
  SENTENCE_COMPLETION: 'Sentence Completion',
  SUMMARY_COMPLETION: 'Summary Completion',
  NOTE_COMPLETION: 'Note Completion',
  TABLE_COMPLETION: 'Table Completion',
  FLOW_CHART_COMPLETION: 'Flow-chart Completion',
  DIAGRAM_LABELING: 'Diagram Labeling',
  SHORT_ANSWER: 'Short Answer',
  TASK1: 'Writing Task 1',
  TASK2: 'Writing Task 2',
  PART1: 'Speaking Part 1',
  PART2: 'Speaking Part 2',
  PART3: 'Speaking Part 3',
};

const formatQtLabel = (qt: string) =>
  QUESTION_TYPE_LABELS[qt] ||
  qt
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

const skillMeta: Record<Exclude<Skill, 'all'>, {
  icon: string;
  color: string;
  bg: string;
  ring: string;
}> = {
  reading: { icon: '📖', color: 'bg-[#6366f1]', bg: 'bg-[#eef2ff]', ring: 'ring-[#6366f1]' },
  listening: { icon: '🎧', color: 'bg-[#06b6d4]', bg: 'bg-[#cffafe]', ring: 'ring-[#06b6d4]' },
  writing: { icon: '✍️', color: 'bg-[#fb7185]', bg: 'bg-[#fff1f2]', ring: 'ring-[#fb7185]' },
  speaking: { icon: '🎤', color: 'bg-[#a855f7]', bg: 'bg-[#f3e8ff]', ring: 'ring-[#a855f7]' },
};

const diffMeta: Record<Exclude<Diff, 'all'>, { label: string; pill: string }> = {
  easy: { label: 'Dễ', pill: 'bg-[#d1fae5] text-[#047857]' },
  medium: { label: 'Trung bình', pill: 'bg-[#fef3c7] text-[#b45309]' },
  hard: { label: 'Khó', pill: 'bg-[#fee2e2] text-[#b91c1c]' },
  veryHard: { label: 'Rất khó', pill: 'bg-[#7f1d1d] text-white' },
};

function StackedButton({
  children,
  tone = 'indigo',
  size = 'md',
  className = '',
  onClick,
}: {
  children: React.ReactNode;
  tone?: 'indigo' | 'cyan' | 'coral' | 'ghost' | 'amber';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  onClick?: () => void;
}) {
  const styles = {
    indigo: 'bg-[#6366f1] text-white shadow-[0_4px_0_#4338ca] hover:brightness-110',
    cyan: 'bg-[#06b6d4] text-white shadow-[0_4px_0_#0891b2] hover:brightness-110',
    coral: 'bg-[#fb7185] text-white shadow-[0_4px_0_#e11d48] hover:brightness-110',
    amber: 'bg-[#f59e0b] text-white shadow-[0_4px_0_#b45309] hover:brightness-110',
    ghost: 'bg-white text-[#6366f1] border-2 border-[#e6e6ed] shadow-[0_2px_0_#e6e6ed] hover:border-[#6366f1]',
  };
  const sz = size === 'sm' ? 'px-3 py-1.5 text-xs' : size === 'lg' ? 'px-7 py-3.5 text-base' : 'px-4 py-2 text-sm';
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${styles[tone]} ${sz} font-extrabold uppercase tracking-wide rounded-2xl active:translate-y-[2px] active:shadow-[0_2px_0] transition-all ${className}`}
    >
      {children}
    </button>
  );
}

function FilterPill({
  active,
  onClick,
  children,
  count,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 px-4 py-2 rounded-2xl font-extrabold text-sm transition-all border-2 ${
        active
          ? 'bg-[#6366f1] text-white border-[#4338ca] shadow-[0_3px_0_#4338ca]'
          : 'bg-white text-[#1e1b4b] border-[#e6e6ed] shadow-[0_2px_0_#e6e6ed] hover:border-[#6366f1]'
      }`}
    >
      {children}
      {count !== undefined && (
        <span
          className={`text-[10px] px-1.5 py-0.5 rounded-md ${
            active ? 'bg-white/20' : 'bg-[#f1f1f6] text-[#64748b]'
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}

function formatRelativeVi(date: Date | null): string {
  if (!date) return '';
  const ms = Date.now() - new Date(date).getTime();
  const sec = Math.floor(ms / 1000);
  if (sec < 60) return 'vừa xong';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} phút trước`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} giờ trước`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day} ngày trước`;
  const wk = Math.floor(day / 7);
  if (wk < 4) return `${wk} tuần trước`;
  const mo = Math.floor(day / 30);
  if (mo < 12) return `${mo} tháng trước`;
  return `${Math.floor(day / 365)} năm trước`;
}

function TestCard({
  t,
  activeQuestionType,
  isRecommended = false,
  onStart,
}: {
  t: DiscoveryTestItem;
  activeQuestionType?: string;
  isRecommended?: boolean;
  onStart: () => void;
}) {
  const skill = skillMeta[t.skill];
  const diff = diffMeta[t.difficulty];
  const qtList = t.questionTypes ?? [];
  const qtCounts = t.questionTypeCounts ?? {};
  const displayedTypes = activeQuestionType && activeQuestionType !== 'all' && qtList.includes(activeQuestionType)
    ? [activeQuestionType, ...qtList.filter((q) => q !== activeQuestionType)].slice(0, 3)
    : qtList.slice(0, 3);

  return (
    <motion.div
      whileHover={{ y: -3 }}
      className={`bg-white rounded-3xl border-2 p-5 cursor-pointer transition-all relative overflow-hidden ${
        isRecommended
          ? 'border-[#6366f1] ring-2 ring-[#6366f1]/25 shadow-[0_4px_0_#4338ca]'
          : 'border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] hover:shadow-[0_5px_0_#e6e6ed] hover:border-[#6366f1]/40'
      }`}
    >
      {isRecommended ? (
        <div className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-[#6366f1] text-white text-[10px] font-extrabold uppercase tracking-wider shadow-[0_2px_0_#4338ca]">
          ✨ Gợi ý hôm nay
        </div>
      ) : (
        t.isNew && (
          <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full bg-[#fb7185] text-white text-[10px] font-extrabold uppercase tracking-wider shadow-[0_2px_0_#e11d48]">
            Mới
          </div>
        )
      )}

      <div className="flex items-start gap-3 mb-4">
        <div
          className={`w-12 h-12 rounded-2xl ${skill.color} text-white shadow-[0_3px_0_rgba(0,0,0,0.15)] flex items-center justify-center text-xl flex-none`}
        >
          {skill.icon}
        </div>
        <div className="flex-1 min-w-0 pr-12">
          <h3 className="font-extrabold text-[#1e1b4b] leading-snug">{t.title}</h3>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span
          className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${diff.pill}`}
        >
          {diff.label}
        </span>
        <span className="text-xs text-[#64748b]">⏱ {t.duration} phút</span>
        <span className="text-xs text-[#64748b]">· {t.questions} câu</span>
      </div>

      {displayedTypes.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {displayedTypes.map((qt) => {
            const isHighlighted = activeQuestionType === qt;
            const count = qtCounts[qt];
            return (
              <span
                key={qt}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                  isHighlighted
                    ? 'bg-[#eef2ff] text-[#4338ca] border-[#818cf8]'
                    : 'bg-[#f8fafc] text-[#475569] border-[#e2e8f0]'
                }`}
              >
                {formatQtLabel(qt)}
                {count && t.skill !== 'writing' && t.skill !== 'speaking' ? ` ×${count}` : ''}
              </span>
            );
          })}
          {qtList.length > displayedTypes.length && (
            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[#f1f5f9] text-[#64748b]">
              +{qtList.length - displayedTypes.length} dạng
            </span>
          )}
        </div>
      )}

      {t.bestBand !== null ? (
        <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#eef2ff] border border-[#a5b4fc]/40 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#6366f1] to-[#a855f7] text-white flex items-center justify-center font-black text-sm shadow-[0_2px_0_#4338ca]">
            {t.bestBand.toFixed(1)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#4338ca]">
              Best band
            </div>
            <div className="text-xs text-[#64748b]">
              Đã làm {t.attempts} lần
              {t.lastFinishedAt ? ` · Lần cuối: ${formatRelativeVi(new Date(t.lastFinishedAt))}` : ''}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-2 p-3 rounded-2xl bg-[#fafafc] border border-dashed border-[#e6e6ed] mb-4">
          <span className="text-xl">🎯</span>
          <div className="text-xs text-[#64748b] font-semibold">
            Bạn chưa làm bài này
          </div>
        </div>
      )}

      <div className="flex items-center gap-2">
        <StackedButton tone="indigo" className="flex-1" onClick={onStart}>
          {t.bestBand !== null ? '🔄 Thử lại' : '🚀 Bắt đầu'}
        </StackedButton>
      </div>
    </motion.div>
  );
}

export const IELTSTestDiscoveryScreen = ({
  tests,
  counts,
  skill,
  setSkill,
  diff,
  setDiff,
  focusPart = '',
  onClearFocusPart,
  highlightedTestId = '',
  questionType = 'all',
  setQuestionType,
  search,
  setSearch,
  view,
  setView,
  onStartTest,
  onOpenHistory,
}: IELTSTestDiscoveryScreenProps) => {
  const availableQuestionTypes = useMemo(() => {
    const set = new Set<string>();
    tests.forEach((t) => {
      if (skill !== 'all' && t.skill !== skill) return;
      (t.questionTypes || []).forEach((qt) => set.add(qt));
    });
    if (questionType !== 'all') set.add(questionType);
    return Array.from(set).sort();
  }, [tests, skill, questionType]);

  const baseFiltered = useMemo(
    () =>
      tests.filter((t) => {
        if (skill !== 'all' && t.skill !== skill) return false;
        if (diff !== 'all' && t.difficulty !== diff) return false;
        if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      }),
    [tests, skill, diff, search],
  );

  const exactFiltered = useMemo(() => {
    if (questionType === 'all') return baseFiltered;
    return baseFiltered.filter((t) => (t.questionTypes || []).includes(questionType));
  }, [baseFiltered, questionType]);

  const isQtFallback = questionType !== 'all' && exactFiltered.length === 0 && baseFiltered.length > 0;
  const filtered = useMemo(() => {
    const list = isQtFallback ? baseFiltered : exactFiltered;
    if (!highlightedTestId) return list;
    const idx = list.findIndex((item) => item.id === highlightedTestId);
    if (idx <= 0) return list;
    return [list[idx], ...list.slice(0, idx), ...list.slice(idx + 1)];
  }, [isQtFallback, baseFiltered, exactFiltered, highlightedTestId]);
  const hasSubFilters = questionType !== 'all';

  const focusPartLabel = useMemo(() => {
    if (!focusPart || skill === 'reading' || skill === 'listening') return '';
    if (skill === 'writing') return `Task ${focusPart}`;
    if (skill === 'speaking') return `Part ${focusPart}`;
    return '';
  }, [focusPart, skill]);

  return (
    <div className="min-h-screen w-full bg-[#fafafc]">
      <main className="max-w-7xl mx-auto px-6 py-6">
        {/* Hero stats */}
        <section className="grid md:grid-cols-3 gap-4 mb-6">
          <div className="md:col-span-2 relative bg-gradient-to-br from-[#1e1b4b] via-[#312e81] to-[#4338ca] rounded-3xl p-6 text-white shadow-[0_4px_0_#0b0a1f] overflow-hidden">
            <div className="absolute -top-12 -right-12 w-56 h-56 bg-[#6366f1]/30 rounded-full blur-3xl" />
            <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-[#fb7185]/20 rounded-full blur-3xl" />
            <div className="relative">
              <div className="text-[10px] font-bold uppercase tracking-wider opacity-90 mb-1">
                Practice tests
              </div>
              <h1
                className="text-3xl font-black mb-2"
                style={{ fontFamily: 'Nunito' }}
              >
                Khám phá {tests.length}+ bài thi
              </h1>
              <p className="opacity-80 text-sm mb-5 max-w-md">
                Lọc theo kỹ năng, độ khó. Xem lại band tốt nhất và lịch sử làm bài của bạn.
              </p>
              {onOpenHistory && (
                <button
                  type="button"
                  onClick={onOpenHistory}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white text-[#312e81] text-xs font-extrabold uppercase tracking-wide shadow-[0_3px_0_rgba(0,0,0,0.28)] hover:brightness-95 active:translate-y-[1px] transition-all"
                >
                  📜 Lịch sử làm bài
                </button>
              )}
            </div>
          </div>

          <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b] mb-2">
              Theo kỹ năng
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="px-2 py-1.5 rounded-lg bg-[#eef2ff]">
                <span className="font-extrabold text-[#4338ca]">📖 {counts.reading}</span>{' '}
                <span className="text-[#64748b]">Reading</span>
              </div>
              <div className="px-2 py-1.5 rounded-lg bg-[#cffafe]">
                <span className="font-extrabold text-[#0e7490]">🎧 {counts.listening}</span>{' '}
                <span className="text-[#64748b]">Listening</span>
              </div>
              <div className="px-2 py-1.5 rounded-lg bg-[#fff1f2]">
                <span className="font-extrabold text-[#e11d48]">✍️ {counts.writing}</span>{' '}
                <span className="text-[#64748b]">Writing</span>
              </div>
              <div className="px-2 py-1.5 rounded-lg bg-[#f3e8ff]">
                <span className="font-extrabold text-[#7e22ce]">🎤 {counts.speaking}</span>{' '}
                <span className="text-[#64748b]">Speaking</span>
              </div>
            </div>
          </div>
        </section>

        {/* Skill filter */}
        <section className="mb-4">
          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#64748b] mb-2">
            Theo kỹ năng
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <FilterPill active={skill === 'all'} onClick={() => setSkill('all')} count={counts.all}>
              Tất cả
            </FilterPill>
            <FilterPill active={skill === 'reading'} onClick={() => setSkill('reading')} count={counts.reading}>
              📖 Reading
            </FilterPill>
            <FilterPill active={skill === 'listening'} onClick={() => setSkill('listening')} count={counts.listening}>
              🎧 Listening
            </FilterPill>
            <FilterPill active={skill === 'writing'} onClick={() => setSkill('writing')} count={counts.writing}>
              ✍️ Writing
            </FilterPill>
            <FilterPill active={skill === 'speaking'} onClick={() => setSkill('speaking')} count={counts.speaking}>
              🎤 Speaking
            </FilterPill>
          </div>
        </section>

        {/* Search + secondary filters */}
        <section className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_2px_0_#e6e6ed] p-4 mb-6 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748b]">🔍</span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo tên đề..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl border-2 border-[#e6e6ed] bg-[#fafafc] text-[#1e1b4b] placeholder:text-[#94a3b8] [color-scheme:light] focus:bg-white focus:border-[#6366f1] focus:shadow-[0_0_0_4px_rgba(99,102,241,0.15)] font-semibold text-sm outline-none transition-all"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-[#64748b]">Độ khó:</span>
              {(['all', 'easy', 'medium', 'hard', 'veryHard'] as Diff[]).map((d) => (
                <button
                  type="button"
                  key={d}
                  onClick={() => setDiff(d)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all border-2 ${
                    diff === d
                      ? 'bg-[#6366f1] text-white border-[#4338ca] shadow-[0_2px_0_#4338ca]'
                      : 'bg-white text-[#64748b] border-[#e6e6ed] shadow-[0_1px_0_#e6e6ed] hover:border-[#6366f1]'
                  }`}
                >
                  {d === 'all' ? 'Tất cả' : diffMeta[d].label}
                </button>
              ))}
            </div>

            <div className="ml-auto flex items-center gap-2">
              <span className="text-xs font-bold text-[#64748b]">Hiển thị:</span>
              <div className="flex bg-[#f1f1f6] rounded-xl p-0.5">
                <button
                  type="button"
                  onClick={() => setView('grid')}
                  className={`px-2.5 py-1.5 rounded-lg text-sm transition-all ${
                    view === 'grid'
                      ? 'bg-white text-[#1e1b4b] shadow-[0_1px_0_#e6e6ed]'
                      : 'text-[#64748b] hover:text-[#1e1b4b]'
                  }`}
                  aria-label="Grid view"
                >
                  ⊞
                </button>
                <button
                  type="button"
                  onClick={() => setView('list')}
                  className={`px-2.5 py-1.5 rounded-lg text-sm transition-all ${
                    view === 'list'
                      ? 'bg-white text-[#1e1b4b] shadow-[0_1px_0_#e6e6ed]'
                      : 'text-[#64748b] hover:text-[#1e1b4b]'
                  }`}
                  aria-label="List view"
                >
                  ☰
                </button>
              </div>
            </div>
          </div>

          {setQuestionType && (
            <div className="flex flex-wrap items-center gap-3 pt-2.5 border-t border-[#f1f1f6]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#64748b]">Dạng câu hỏi:</span>
                <select
                  value={questionType}
                  onChange={(e) => setQuestionType(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border-2 border-[#e6e6ed] bg-white text-[#1e1b4b] [color-scheme:light] text-xs font-extrabold outline-none focus:border-[#6366f1]"
                >
                  <option value="all">Tất cả dạng</option>
                  {availableQuestionTypes.map((qt) => (
                    <option key={qt} value={qt}>
                      {formatQtLabel(qt)}
                    </option>
                  ))}
                </select>
              </div>

              {hasSubFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setQuestionType('all');
                  }}
                  className="ml-auto px-3 py-1.5 rounded-xl text-xs font-extrabold text-[#e11d48] bg-[#fff1f2] border border-[#fda4af] hover:bg-[#ffe4e6] transition-all"
                >
                  ✕ Xóa lọc dạng câu hỏi
                </button>
              )}
            </div>
          )}
        </section>

        {(focusPartLabel || questionType !== 'all' || isQtFallback) && (
          <section className="space-y-2.5 mb-5">
            {(focusPartLabel || (questionType !== 'all' && !isQtFallback)) && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#eef2ff] border-2 border-[#c7d2fe] px-4 py-3 text-xs text-[#312e81]">
                <div className="flex items-start gap-2.5">
                  <span className="text-base leading-none mt-0.5">🎯</span>
                  <div className="leading-relaxed">
                    <span className="font-extrabold">Chú ý khi luyện tập:</span>{' '}
                    Làm <strong>trọn 1 đề chuẩn</strong> để rèn sức bền &amp; tốc độ phòng thi thật
                    {questionType !== 'all' && (
                      <>
                        {' '}— chú ý các câu dạng <strong>{formatQtLabel(questionType)}</strong>
                      </>
                    )}
                    {focusPartLabel && questionType === 'all' && (
                      <>
                        {' '}— chú ý phần <strong>{focusPartLabel}</strong>
                      </>
                    )}
                    .
                  </div>
                </div>
                {onClearFocusPart && focusPartLabel && (
                  <button
                    type="button"
                    onClick={onClearFocusPart}
                    className="px-2.5 py-1 rounded-xl bg-white text-[#4338ca] border border-[#c7d2fe] font-bold hover:bg-[#e0e7ff] transition-all"
                  >
                    Ẩn gợi ý
                  </button>
                )}
              </div>
            )}

            {isQtFallback && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#fffbeb] border-2 border-[#fcd34d] px-4 py-3 text-xs text-[#92400e]">
                <div>
                  <span className="font-extrabold">Chưa có đề phù hợp khớp đúng dạng {formatQtLabel(questionType)}.</span>{' '}
                  Đang hiển thị toàn bộ đề {skill !== 'all' ? skill.toUpperCase() : ''} hiện có để bạn tiếp tục luyện full đề.
                </div>
                {setQuestionType && (
                  <button
                    type="button"
                    onClick={() => setQuestionType('all')}
                    className="px-2.5 py-1 rounded-xl bg-white text-[#b45309] border border-[#fcd34d] font-extrabold hover:bg-[#fef3c7] transition-all"
                  >
                    Bỏ lọc dạng
                  </button>
                )}
              </div>
            )}
          </section>
        )}

        {/* Results */}
        <section>
          <div className="flex items-baseline justify-between mb-4">
            <h2
              className="text-xl font-black text-[#1e1b4b]"
              style={{ fontFamily: 'Nunito' }}
            >
              {filtered.length} bài thi{' '}
              {skill !== 'all' && <span className="text-[#6366f1]">{skillMeta[skill].icon}</span>}
            </h2>
          </div>

          <div
            className={`grid gap-4 ${
              view === 'grid' ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'
            }`}
          >
            {filtered.map((t) => (
              <TestCard
                key={t.id}
                t={t}
                activeQuestionType={questionType}
                isRecommended={Boolean(highlightedTestId && t.id === highlightedTestId)}
                onStart={() => onStartTest(t)}
              />
            ))}
          </div>

          {filtered.length === 0 && (
            <div className="bg-white rounded-3xl border-2 border-dashed border-[#e6e6ed] p-12 text-center">
              <div className="text-6xl mb-3">🦉</div>
              <div className="text-lg font-extrabold text-[#1e1b4b]">
                Không tìm thấy bài thi nào
              </div>
              <div className="text-sm text-[#64748b] mt-1">
                Thử bỏ bớt bộ lọc hoặc tìm từ khóa khác
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
