const LEVEL_TO_CEFR = {
  Low: "A2",
  Mid: "B2",
  High: "C1",
  Great: "C2",
};

function parseJsonArray(raw) {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function normalizeExamples(raw) {
  const items = parseJsonArray(raw);
  const out = [];
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    const sentence =
      typeof item.sentence === "string" ? item.sentence.trim() : "";
    if (!sentence) continue;
    const note = typeof item.note === "string" ? item.note.trim() : "";
    out.push(note ? { sentence, note } : { sentence });
  }
  return out;
}

export function normalizeCommonMistakes(raw) {
  const items = parseJsonArray(raw);
  const out = [];
  for (const item of items) {
    if (!item || typeof item !== "object") continue;
    if (Boolean(item.type) && item.type !== "error_correction") {
      continue;
    }
    const wrongRaw =
      typeof item.wrong === "string"
        ? item.wrong
        : typeof item.mistake === "string"
        ? item.mistake
        : "";
    const rightRaw =
      typeof item.right === "string"
        ? item.right
        : typeof item.correction === "string"
        ? item.correction
        : typeof item.correct === "string"
        ? item.correct
        : "";
    const wrong = wrongRaw.trim();
    const right = rightRaw.trim();
    if (!wrong || !right || wrong.toLowerCase() === right.toLowerCase()) {
      continue;
    }
    const explanation =
      typeof item.explanation === "string" ? item.explanation.trim() : "";
    out.push(explanation ? { wrong, right, explanation } : { wrong, right });
  }
  return out;
}

export function normalizeLessonPayload(raw) {
  if (!raw || typeof raw !== "object") return null;
  const src =
    raw.data && typeof raw.data === "object" && !Array.isArray(raw.data)
      ? raw.data
      : raw;
  if (!src.idGrammar && !src.title) return null;

  const p = src.progress && typeof src.progress === "object" ? src.progress : {};

  return {
    idGrammar: src.idGrammar || "",
    title: src.title || "",
    explanation: typeof src.explanation === "string" ? src.explanation : "",
    level: src.level || "Mid",
    cefr: src.cefr || LEVEL_TO_CEFR[src.level] || "B1",
    examples: normalizeExamples(src.examples),
    commonMistakes: normalizeCommonMistakes(src.commonMistakes),
    exerciseCount: Number.isFinite(Number(src.exerciseCount))
      ? Number(src.exerciseCount)
      : 0,
    dueCount: Number.isFinite(Number(src.dueCount)) ? Number(src.dueCount) : 0,
    progress: {
      proficiency: p.proficiency || "UNKNOWN",
      totalAttempts: Number(p.totalAttempts) || 0,
      correctCount: Number(p.correctCount) || 0,
      wrongCount: Number(p.wrongCount) || 0,
      accuracy: Number(p.accuracy) || 0,
      violations: Number(p.violations) || 0,
      percentage: Number(p.percentage) || 0,
    },
  };
}

export function parseExplanationBlocks(text) {
  if (typeof text !== "string" || !text.trim()) return [];

  const lines = text.split(/\r?\n/);
  const blocks = [];
  let currentList = null;
  let currentParagraph = [];

  const flushParagraph = () => {
    if (currentParagraph.length > 0) {
      blocks.push({ type: "paragraph", text: currentParagraph.join(" ").trim() });
      currentParagraph = [];
    }
  };

  const flushList = () => {
    if (currentList && currentList.length > 0) {
      blocks.push({ type: "list", items: currentList });
      currentList = null;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }
    const bulletMatch = line.match(/^(?:•|-|\*)\s+(.*)$/);
    if (bulletMatch) {
      flushParagraph();
      if (!currentList) currentList = [];
      const itemText = bulletMatch[1].trim();
      if (itemText) currentList.push(itemText);
    } else {
      flushList();
      currentParagraph.push(line);
    }
  }

  flushParagraph();
  flushList();

  return blocks;
}

export async function loadPracticeQueue({
  preferDue,
  userId,
  fetchDue,
  fetchPractice,
}) {
  if (preferDue && userId) {
    try {
      const dueRes = await fetchDue();
      const dueList = Array.isArray(dueRes?.data) ? dueRes.data : [];
      if (dueList.length > 0) {
        return { queue: dueList, dueMode: true, dueCount: dueList.length };
      }
    } catch {
      // Fall through to normal practice set on due-review fetch failure.
    }
  }

  try {
    const data = await fetchPractice();
    const list = Array.isArray(data?.data)
      ? data.data
      : Array.isArray(data)
      ? data
      : [];
    return { queue: list, dueMode: false, dueCount: 0 };
  } catch {
    return { queue: [], dueMode: false, dueCount: 0 };
  }
}
