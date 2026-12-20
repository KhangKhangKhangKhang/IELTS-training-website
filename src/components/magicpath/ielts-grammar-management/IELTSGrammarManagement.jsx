import React, { useState, useEffect, useMemo } from "react";
import { motion as Motion } from "framer-motion";
import { ClipboardList, Eye, FolderPlus, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { PaginationStacked } from "@/components/shared/PaginationStacked";
import AppModal from "@/components/shared/AppModal";

const LEVEL_META = {
  Low: { label: "Cơ bản", tone: "bg-[#d1fae5] text-[#047857]", cefr: "A2–B1" },
  Mid: { label: "Trung cấp", tone: "bg-[#cffafe] text-[#0e7490]", cefr: "B1–B2" },
  High: { label: "Cao cấp", tone: "bg-[#fef3c7] text-[#b45309]", cefr: "B2–C1" },
  Great: { label: "Nâng cao", tone: "bg-[#fff1f2] text-[#e11d48]", cefr: "C1–C2" },
};

function Card({ children, className = "" }) {
  return (
    <div
      className={`bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_2px_0_#e6e6ed] ${className}`}
    >
      {children}
    </div>
  );
}

function StackedButton({
  children,
  tone = "indigo",
  size = "md",
  className = "",
  onClick,
  disabled = false,
  type = "button",
}) {
  const styles = {
    indigo:
      "bg-[#6366f1] text-white shadow-[0_3px_0_#4338ca] hover:brightness-110",
    coral:
      "bg-[#fb7185] text-white shadow-[0_3px_0_#e11d48] hover:brightness-110",
    cyan: "bg-[#06b6d4] text-white shadow-[0_3px_0_#0891b2] hover:brightness-110",
    amber:
      "bg-[#f59e0b] text-white shadow-[0_3px_0_#b45309] hover:brightness-110",
    emerald:
      "bg-[#10b981] text-white shadow-[0_3px_0_#047857] hover:brightness-110",
    rose: "bg-[#ef4444] text-white shadow-[0_3px_0_#b91c1c] hover:brightness-110",
    ghost:
      "bg-white text-[#475569] border-2 border-[#e6e6ed] shadow-[0_2px_0_#e6e6ed] hover:border-[#6366f1] hover:text-[#4338ca]",
  };
  const sz =
    size === "sm"
      ? "px-3 py-1.5 text-xs"
      : size === "lg"
      ? "px-5 py-2.5 text-xs sm:text-sm"
      : "px-4 py-2 text-xs";
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`${styles[tone] || styles.indigo} ${sz} inline-flex items-center justify-center gap-1.5 font-extrabold uppercase tracking-wide rounded-2xl active:translate-y-[1px] active:shadow-[0_1px_0] transition-all cursor-pointer disabled:opacity-50 ${className}`}
    >
      {children}
    </button>
  );
}

function StatCard({ icon, label, value, tone = "indigo" }) {
  const toneMap = {
    indigo: "bg-[#eef2ff] text-[#4338ca]",
    emerald: "bg-[#d1fae5] text-[#047857]",
    amber: "bg-[#fef3c7] text-[#b45309]",
    coral: "bg-[#fff1f2] text-[#e11d48]",
  };
  return (
    <Card className="p-4 flex items-center gap-3">
      <div
        className={`w-11 h-11 rounded-2xl flex items-center justify-center text-lg shrink-0 ${
          toneMap[tone] || toneMap.indigo
        }`}
      >
        {icon}
      </div>
      <div>
        <div
          className="text-2xl font-black text-[#1e1b4b] leading-none"
          style={{ fontFamily: "Nunito, sans-serif" }}
        >
          {value}
        </div>
        <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b] mt-1">
          {label}
        </div>
      </div>
    </Card>
  );
}

function CategoryRow({ c, onEdit, onDelete }) {
  return (
    <Motion.div
      whileHover={{ y: -1 }}
      className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-4 rounded-2xl border-2 border-[#e6e6ed] bg-white hover:border-[#6366f1] hover:bg-[#fafaff] transition-all"
    >
      <div className="flex items-center gap-3.5 flex-1 min-w-0">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#a855f7] text-white flex items-center justify-center text-lg shrink-0 shadow-[0_2px_0_#4338ca]">
          {c.isSystem ? "🌐" : "📁"}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-extrabold text-[#1e1b4b] truncate">{c.name}</h3>
            {c.isSystem ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#f1f1f6] text-[#64748b]">
                HỆ THỐNG
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#eef2ff] text-[#4338ca]">
                {c.ownerName || "CỦA TÔI"}
              </span>
            )}
          </div>
          <p className="text-xs text-[#64748b] mt-0.5 line-clamp-1">
            {c.description || "Chưa có mô tả cho danh mục này"}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
        <span className="text-xs font-extrabold text-[#4338ca] bg-[#eef2ff] px-3 py-1 rounded-xl">
          {c.count} bài học
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border-2 border-[#e6e6ed] hover:border-[#6366f1] hover:text-[#4338ca] text-[#475569] text-xs font-bold transition cursor-pointer"
            title="Chỉnh sửa danh mục"
          >
            <Pencil className="w-3.5 h-3.5" />
            Sửa
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="w-8 h-8 rounded-xl bg-white border-2 border-[#e6e6ed] hover:border-[#ef4444] hover:text-[#ef4444] text-[#64748b] flex items-center justify-center transition cursor-pointer"
            title="Xóa danh mục"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </Motion.div>
  );
}

function GrammarRow({
  g,
  indexNum,
  catMap,
  onPreview,
  onManageExercises,
  onEdit,
  onDelete,
  onAssign,
}) {
  const lvl = LEVEL_META[g.level] || LEVEL_META.Mid;
  return (
    <Motion.div
      whileHover={{ y: -1 }}
      className="flex flex-col md:flex-row md:items-center gap-3.5 p-4 rounded-2xl border-2 border-[#e6e6ed] bg-white hover:border-[#6366f1] hover:bg-[#fafaff] transition-all"
    >
      <div className="flex items-start gap-3.5 flex-1 min-w-0">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#a855f7] text-white flex items-center justify-center font-black text-xs shrink-0 shadow-[0_2px_0_#4338ca]">
          {String(indexNum).padStart(2, "0")}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-extrabold text-[#1e1b4b] text-sm sm:text-base">
              {g.title}
            </h3>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${lvl.tone}`}
            >
              {lvl.label} · {lvl.cefr}
            </span>
          </div>
          <p className="text-xs text-[#64748b] mt-1 line-clamp-1">
            {g.description || "Chưa có phần giải thích lý thuyết"}
          </p>
          <div className="flex items-center gap-1.5 mt-2 flex-wrap">
            {g.categories.length > 0 ? (
              g.categories.map((cid) => {
                const cat = catMap[cid];
                return cat ? (
                  <span
                    key={cid}
                    className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[#eef2ff] text-[#4338ca]"
                  >
                    📂 {cat.name}
                  </span>
                ) : null;
              })
            ) : (
              <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[#f1f5f9] text-[#94a3b8]">
                Chưa gán danh mục
              </span>
            )}
            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[#ecfdf5] text-[#047857]">
              ✨ {g.examplesCount ?? 0} ví dụ
            </span>
            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[#fff1f2] text-[#be123c]">
              ⚠️ {g.mistakesCount ?? 0} lỗi sai
            </span>
            <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-[#f8fafc] border border-[#e2e8f0] text-[#475569]">
              📝 {g.exerciseCount ?? 0} bài tập
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-1.5 shrink-0 flex-wrap">
        {onPreview && (
          <button
            type="button"
            onClick={onPreview}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#f8fafc] border-2 border-[#e6e6ed] hover:border-[#6366f1] hover:text-[#4338ca] text-[#475569] text-xs font-bold transition cursor-pointer"
            title="Xem trang bài học"
          >
            <Eye className="w-3.5 h-3.5" />
            Xem
          </button>
        )}
        {onManageExercises && (
          <button
            type="button"
            onClick={onManageExercises}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#ecfeff] border-2 border-[#a5f3fc] hover:bg-[#cffafe] text-[#0e7490] text-xs font-extrabold transition cursor-pointer"
            title="Quản lý bài tập luyện tập"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            Bài tập
          </button>
        )}
        <button
          type="button"
          onClick={onAssign}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border-2 border-[#e6e6ed] hover:border-[#6366f1] hover:text-[#4338ca] text-[#475569] text-xs font-bold transition cursor-pointer"
          title="Gán vào danh mục"
        >
          <FolderPlus className="w-3.5 h-3.5" />
          Danh mục
        </button>
        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#eef2ff] border-2 border-[#c7d2fe] hover:bg-[#e0e7ff] text-[#4338ca] text-xs font-extrabold transition cursor-pointer"
          title="Chỉnh sửa bài học"
        >
          <Pencil className="w-3.5 h-3.5" />
          Sửa
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="w-8 h-8 rounded-xl bg-white border-2 border-[#e6e6ed] hover:border-[#ef4444] hover:text-[#ef4444] text-[#64748b] flex items-center justify-center transition cursor-pointer"
          title="Xóa bài học"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </Motion.div>
  );
}

export const IELTSGrammarManagement = ({
  externalCategories = [],
  externalGrammars = [],
  onEditGrammar,
  onManageExercises,
  onPreviewGrammar,
  onDeleteGrammar,
  onCreateCategory,
  onSaveCategory,
  onDeleteCategory,
  onAssignGrammar,
  onCreateNew,
}) => {
  const [tab, setTab] = useState("grammars");
  const [categories, setCategories] = useState(externalCategories);
  const [grammars, setGrammars] = useState(externalGrammars);
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [categoryModal, setCategoryModal] = useState(null); // { mode: 'create'|'edit', id?, name, description }
  const [assignGrammar, setAssignGrammar] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null); // { kind: 'grammar'|'category', item }

  useEffect(() => {
    setCategories(externalCategories);
  }, [externalCategories]);
  useEffect(() => {
    setGrammars(externalGrammars);
  }, [externalGrammars]);

  const catMap = useMemo(
    () =>
      categories.reduce((acc, c) => {
        acc[c.id] = c;
        return acc;
      }, {}),
    [categories]
  );

  const filteredGrammars = useMemo(
    () =>
      grammars.filter((g) => {
        const q = search.trim().toLowerCase();
        const matchSearch =
          !q ||
          g.title.toLowerCase().includes(q) ||
          (g.description || "").toLowerCase().includes(q);
        const matchLevel = levelFilter === "all" || g.level === levelFilter;
        const matchCategory =
          categoryFilter === "all" ||
          (categoryFilter === "unassigned"
            ? g.categories.length === 0
            : g.categories.includes(categoryFilter));
        return matchSearch && matchLevel && matchCategory;
      }),
    [grammars, search, levelFilter, categoryFilter]
  );

  const filteredCategories = useMemo(
    () =>
      categories.filter((c) => {
        const q = search.trim().toLowerCase();
        return (
          !q ||
          c.name.toLowerCase().includes(q) ||
          (c.description || "").toLowerCase().includes(q)
        );
      }),
    [categories, search]
  );

  const PAGE_SIZE = 10;
  const [grammarPage, setGrammarPage] = useState(1);
  const [categoryPage, setCategoryPage] = useState(1);

  useEffect(() => {
    setGrammarPage(1);
  }, [search, levelFilter, categoryFilter, tab]);
  useEffect(() => {
    setCategoryPage(1);
  }, [search, tab]);

  const paginatedGrammars = useMemo(() => {
    const start = (grammarPage - 1) * PAGE_SIZE;
    return filteredGrammars.slice(start, start + PAGE_SIZE);
  }, [filteredGrammars, grammarPage]);

  const paginatedCategories = useMemo(() => {
    const start = (categoryPage - 1) * PAGE_SIZE;
    return filteredCategories.slice(start, start + PAGE_SIZE);
  }, [filteredCategories, categoryPage]);

  const grammarTotalPages = Math.max(
    1,
    Math.ceil(filteredGrammars.length / PAGE_SIZE)
  );
  const categoryTotalPages = Math.max(
    1,
    Math.ceil(filteredCategories.length / PAGE_SIZE)
  );

  const stats = {
    total: grammars.length,
    low: grammars.filter((g) => g.level === "Low").length,
    mid: grammars.filter((g) => g.level === "Mid").length,
    high: grammars.filter((g) => g.level === "High" || g.level === "Great").length,
  };

  const handleConfirmDelete = () => {
    if (!confirmDelete) return;
    if (confirmDelete.kind === "grammar") {
      onDeleteGrammar?.(confirmDelete.item);
    } else {
      onDeleteCategory?.(confirmDelete.item);
    }
    setConfirmDelete(null);
  };

  const handleSubmitCategory = () => {
    if (!categoryModal || !categoryModal.name.trim()) return;
    if (categoryModal.mode === "create") {
      onCreateCategory?.({
        name: categoryModal.name.trim(),
        description: categoryModal.description.trim(),
      });
    } else {
      onSaveCategory?.({
        id: categoryModal.id,
        name: categoryModal.name.trim(),
        description: categoryModal.description.trim(),
      });
    }
    setCategoryModal(null);
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-[#f1f1f6] via-[#eef2ff] to-[#f1f1f6] py-6 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-6xl space-y-5">
        {/* Header */}
        <Card className="p-6">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#fb7185] flex items-center justify-center text-2xl shadow-[0_4px_0_#4338ca] shrink-0">
              📘
            </div>
            <div className="flex-1 min-w-0">
              <h1
                className="text-2xl font-black text-[#1e1b4b]"
                style={{ fontFamily: "Nunito, sans-serif" }}
              >
                Quản lý Bài học Ngữ pháp
              </h1>
              <p className="text-sm text-[#64748b] font-medium">
                Soạn lý thuyết trọng tâm, ví dụ IELTS, lỗi sai thường gặp và phân nhóm theo danh mục
              </p>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <StackedButton
                tone="ghost"
                size="md"
                onClick={() =>
                  setCategoryModal({ mode: "create", name: "", description: "" })
                }
              >
                <FolderPlus className="w-4 h-4" />
                Tạo danh mục
              </StackedButton>
              <StackedButton tone="indigo" size="lg" onClick={onCreateNew}>
                <Plus className="w-4 h-4" />
                Tạo bài học mới
              </StackedButton>
            </div>
          </div>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon="📚" label="Tổng bài học" value={stats.total} tone="indigo" />
          <StatCard icon="🌱" label="Cơ bản (A2–B1)" value={stats.low} tone="emerald" />
          <StatCard icon="🌿" label="Trung cấp (B1–B2)" value={stats.mid} tone="amber" />
          <StatCard icon="🔥" label="Cao cấp & Nâng cao" value={stats.high} tone="coral" />
        </div>

        {/* Tabs + Toolbar */}
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2 mb-4 border-b-2 border-[#e6e6ed] flex-wrap">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTab("grammars")}
                className={`px-4 py-2.5 text-sm font-extrabold uppercase tracking-wide border-b-4 transition-all cursor-pointer ${
                  tab === "grammars"
                    ? "border-[#6366f1] text-[#4338ca]"
                    : "border-transparent text-[#64748b] hover:text-[#1e1b4b]"
                }`}
              >
                📘 Bài học ngữ pháp
                <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] bg-[#eef2ff] text-[#4338ca]">
                  {grammars.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setTab("categories")}
                className={`px-4 py-2.5 text-sm font-extrabold uppercase tracking-wide border-b-4 transition-all cursor-pointer ${
                  tab === "categories"
                    ? "border-[#6366f1] text-[#4338ca]"
                    : "border-transparent text-[#64748b] hover:text-[#1e1b4b]"
                }`}
              >
                📂 Danh mục
                <span className="ml-2 px-2 py-0.5 rounded-full text-[10px] bg-[#f1f1f6] text-[#64748b]">
                  {categories.length}
                </span>
              </button>
            </div>
          </div>

          {/* Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  tab === "grammars"
                    ? "Tìm theo tên chủ điểm hoặc nội dung lý thuyết..."
                    : "Tìm theo tên danh mục hoặc mô tả..."
                }
                className="w-full pl-10 pr-3 py-2.5 rounded-2xl border-2 border-[#e6e6ed] bg-white text-sm font-medium text-[#1e1b4b] placeholder:text-[#94a3b8] focus:border-[#6366f1] outline-none"
              />
            </div>

            {tab === "grammars" && (
              <div className="flex items-center gap-2 flex-wrap">
                {categories.length > 0 && (
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-3 py-2 rounded-2xl border-2 border-[#e6e6ed] bg-white text-xs font-bold text-[#1e1b4b] outline-none focus:border-[#6366f1]"
                  >
                    <option value="all">Tất cả danh mục</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                    <option value="unassigned">Chưa gán danh mục</option>
                  </select>
                )}

                <div className="flex gap-1.5 flex-wrap">
                  {["all", "Low", "Mid", "High", "Great"].map((lv) => (
                    <button
                      type="button"
                      key={lv}
                      onClick={() => setLevelFilter(lv)}
                      className={`px-3 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                        levelFilter === lv
                          ? "bg-[#6366f1] text-white shadow-[0_2px_0_#4338ca]"
                          : "bg-[#f1f1f6] text-[#64748b] hover:bg-[#e6e6ed]"
                      }`}
                    >
                      {lv === "all" ? "Tất cả" : LEVEL_META[lv].label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* List */}
          <div className="space-y-3">
            {tab === "grammars" ? (
              paginatedGrammars.length ? (
                paginatedGrammars.map((g, idx) => (
                  <GrammarRow
                    key={g.id}
                    g={g}
                    indexNum={(grammarPage - 1) * PAGE_SIZE + idx + 1}
                    catMap={catMap}
                    onPreview={onPreviewGrammar ? () => onPreviewGrammar(g) : undefined}
                    onManageExercises={
                      onManageExercises ? () => onManageExercises(g) : undefined
                    }
                    onEdit={() => onEditGrammar?.(g)}
                    onDelete={() => setConfirmDelete({ kind: "grammar", item: g })}
                    onAssign={() => setAssignGrammar({ ...g, categories: [...g.categories] })}
                  />
                ))
              ) : (
                <div className="py-12 text-center space-y-2">
                  <div className="text-3xl">📘</div>
                  <p className="text-sm font-extrabold text-[#1e1b4b]">
                    Chưa có bài học ngữ pháp phù hợp
                  </p>
                  <p className="text-xs text-[#64748b]">
                    Thử đổi bộ lọc tìm kiếm hoặc bấm “Tạo bài học mới” ở góc trên.
                  </p>
                </div>
              )
            ) : paginatedCategories.length ? (
              paginatedCategories.map((c) => (
                <CategoryRow
                  key={c.id}
                  c={c}
                  onEdit={() =>
                    setCategoryModal({
                      mode: "edit",
                      id: c.id,
                      name: c.name,
                      description: c.description || "",
                    })
                  }
                  onDelete={() => setConfirmDelete({ kind: "category", item: c })}
                />
              ))
            ) : (
              <div className="py-12 text-center space-y-2">
                <div className="text-3xl">📂</div>
                <p className="text-sm font-extrabold text-[#1e1b4b]">
                  Chưa có danh mục nào
                </p>
                <p className="text-xs text-[#64748b]">
                  Bấm “Tạo danh mục” để gom nhóm các bài học ngữ pháp theo chủ đề.
                </p>
              </div>
            )}
          </div>

          {/* Pagination */}
          {tab === "grammars" ? (
            <PaginationStacked
              page={grammarPage}
              totalPages={grammarTotalPages}
              onChange={setGrammarPage}
              total={filteredGrammars.length}
              pageSize={PAGE_SIZE}
            />
          ) : (
            <PaginationStacked
              page={categoryPage}
              totalPages={categoryTotalPages}
              onChange={setCategoryPage}
              total={filteredCategories.length}
              pageSize={PAGE_SIZE}
            />
          )}
        </Card>
      </div>

      {/* Create / Edit Category Modal */}
      <AppModal
        open={Boolean(categoryModal)}
        onClose={() => setCategoryModal(null)}
        title={
          categoryModal?.mode === "create"
            ? "Tạo danh mục Ngữ pháp mới"
            : "Chỉnh sửa danh mục Ngữ pháp"
        }
        subtitle="Gom nhóm các bài học ngữ pháp theo chủ đề hoặc cấp độ"
        icon="📂"
        tone="indigo"
        size="md"
        footer={
          <>
            <StackedButton tone="ghost" onClick={() => setCategoryModal(null)}>
              Hủy
            </StackedButton>
            <StackedButton
              tone="indigo"
              disabled={!categoryModal?.name?.trim()}
              onClick={handleSubmitCategory}
            >
              {categoryModal?.mode === "create" ? "Tạo danh mục" : "Lưu thay đổi"}
            </StackedButton>
          </>
        }
      >
        {categoryModal && (
          <div className="space-y-4">
            <div>
              <label className="block text-[11px] font-extrabold text-[#475569] mb-1.5 uppercase tracking-wide">
                Tên danh mục <span className="text-[#e11d48]">*</span>
              </label>
              <input
                value={categoryModal.name}
                onChange={(e) =>
                  setCategoryModal({ ...categoryModal, name: e.target.value })
                }
                placeholder="VD: Ngữ pháp IELTS Writing Task 2"
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#e6e6ed] bg-white text-sm font-bold text-[#1e1b4b] placeholder:text-[#94a3b8] focus:border-[#6366f1] outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold text-[#475569] mb-1.5 uppercase tracking-wide">
                Mô tả ngắn
              </label>
              <textarea
                rows={3}
                value={categoryModal.description}
                onChange={(e) =>
                  setCategoryModal({
                    ...categoryModal,
                    description: e.target.value,
                  })
                }
                placeholder="Mô tả phạm vi nội dung hoặc band mục tiêu của danh mục..."
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#e6e6ed] bg-white text-sm text-[#1e1b4b] placeholder:text-[#94a3b8] focus:border-[#6366f1] outline-none resize-none"
              />
            </div>
          </div>
        )}
      </AppModal>

      {/* Assign Category Modal */}
      <AppModal
        open={Boolean(assignGrammar)}
        onClose={() => setAssignGrammar(null)}
        title="Gán bài học vào danh mục"
        subtitle={assignGrammar ? `Bài học: ${assignGrammar.title}` : undefined}
        icon="🏷️"
        tone="indigo"
        size="md"
        footer={
          <>
            <StackedButton tone="ghost" onClick={() => setAssignGrammar(null)}>
              Hủy
            </StackedButton>
            <StackedButton
              tone="emerald"
              onClick={() => {
                if (assignGrammar) {
                  onAssignGrammar?.(assignGrammar, assignGrammar.categories);
                }
                setAssignGrammar(null);
              }}
            >
              Lưu phân nhóm
            </StackedButton>
          </>
        }
      >
        {assignGrammar && (
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {categories.map((c) => {
              const checked = assignGrammar.categories.includes(c.id);
              return (
                <label
                  key={c.id}
                  className={`flex items-center gap-3 p-3 rounded-2xl border-2 cursor-pointer transition-all ${
                    checked
                      ? "border-[#6366f1] bg-[#eef2ff]"
                      : "border-[#e6e6ed] bg-white hover:border-[#c7d2fe]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      const next = checked
                        ? assignGrammar.categories.filter((x) => x !== c.id)
                        : [...assignGrammar.categories, c.id];
                      setAssignGrammar({ ...assignGrammar, categories: next });
                    }}
                    className="w-4 h-4 accent-[#6366f1]"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-extrabold text-[#1e1b4b]">
                      {c.name}
                    </div>
                    <div className="text-[11px] font-semibold text-[#64748b]">
                      {c.isSystem ? "Hệ thống" : c.ownerName || "Của tôi"} · {c.count} bài học
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </AppModal>

      {/* Confirm Delete Modal */}
      <AppModal
        open={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        title={
          confirmDelete?.kind === "category"
            ? "Xóa danh mục Ngữ pháp?"
            : "Xóa bài học Ngữ pháp?"
        }
        subtitle="Hành động này không thể hoàn tác"
        icon="🗑️"
        tone="rose"
        size="sm"
        footer={
          <>
            <StackedButton tone="ghost" onClick={() => setConfirmDelete(null)}>
              Hủy
            </StackedButton>
            <StackedButton tone="rose" onClick={handleConfirmDelete}>
              Xác nhận xóa
            </StackedButton>
          </>
        }
      >
        <p className="text-sm text-[#475569] leading-relaxed">
          Bạn có chắc muốn xóa{" "}
          <strong className="text-[#1e1b4b]">
            “{confirmDelete?.item?.title || confirmDelete?.item?.name}”
          </strong>
          ?
          {confirmDelete?.kind === "category" &&
            " Các bài học bên trong sẽ không còn thuộc danh mục này."}
        </p>
      </AppModal>
    </div>
  );
};

export default IELTSGrammarManagement;
