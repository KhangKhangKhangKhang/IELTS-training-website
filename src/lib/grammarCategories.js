const ICON_POOL = ["🕐", "🔀", "🔑", "🔄", "💬", "🔤", "📘", "📐", "✨", "📝"];
const COLOR_POOL = [
  "from-[#6366f1] to-[#a855f7]",
  "from-[#06b6d4] to-[#0891b2]",
  "from-[#fb7185] to-[#e11d48]",
  "from-[#a855f7] to-[#7e22ce]",
  "from-[#f59e0b] to-[#d97706]",
  "from-[#10b981] to-[#059669]",
];

/**
 * Resolve total grammar lesson count from a category payload returned by either
 * `/grammar/categories/system` (`grammars: [...]`) or
 * `/grammar-categories/get-user-grammar-categories/:idUser` (`_count.grammars`).
 */
export function resolveGrammarCategoryCount(category) {
  if (!category || typeof category !== "object") return 0;
  if (typeof category._count?.grammars === "number") {
    return category._count.grammars;
  }
  if (Array.isArray(category.grammars)) {
    return category.grammars.length;
  }
  if (typeof category.count === "number") {
    return category.count;
  }
  return 0;
}

/**
 * Merge system categories and user categories without losing lesson counts or
 * completed progress when the same system category appears in both lists.
 */
export function buildGrammarCategoryList(systemCategories = [], userCategories = []) {
  const byId = new Map();

  for (const c of Array.isArray(systemCategories) ? systemCategories : []) {
    if (!c?.idGrammarCategory) continue;
    byId.set(c.idGrammarCategory, {
      id: c.idGrammarCategory,
      name: c.name,
      count: resolveGrammarCategoryCount(c),
      done: typeof c.completedCount === "number" ? c.completedCount : 0,
      system: true,
    });
  }

  for (const c of Array.isArray(userCategories) ? userCategories : []) {
    if (!c?.idGrammarCategory) continue;
    const prev = byId.get(c.idGrammarCategory);
    const resolvedCount = resolveGrammarCategoryCount(c);
    const resolvedDone =
      typeof c.completedCount === "number"
        ? c.completedCount
        : prev?.done ?? 0;

    byId.set(c.idGrammarCategory, {
      id: c.idGrammarCategory,
      name: c.name || prev?.name || "",
      count: resolvedCount > 0 ? resolvedCount : prev?.count ?? 0,
      done: resolvedDone,
      system: c.idUser == null ? true : Boolean(prev?.system && c.idUser == null),
    });
  }

  return Array.from(byId.values()).map((c, i) => ({
    ...c,
    icon: ICON_POOL[i % ICON_POOL.length],
    color: COLOR_POOL[i % COLOR_POOL.length],
  }));
}
