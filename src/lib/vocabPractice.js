function escapeRegExp(str) {
  return String(str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Build a visible first-letter + character-count blank so Fill-in exercises eliminate
 * synonym ambiguity without spoiling the word (e.g. "sustainable" -> "s__________ (11)").
 */
export function buildFirstLetterBlank(targetWord) {
  const word = typeof targetWord === "string" ? targetWord.trim() : "";
  if (!word) return "______";
  const tokens = word.split(/\s+/);
  const masked = tokens
    .map((t) => `${t[0]}${"_".repeat(Math.max(1, t.length - 1))}`)
    .join(" ");
  const len = word.replace(/\s+/g, "").length;
  return `${masked} (${len})`;
}

/**
 * Mask occurrences of the target vocabulary word (and common inflections) inside
 * an example sentence so Fill-in and Multiple-Choice exercises never leak the answer.
 */
export function maskTargetWordInExample(
  example,
  targetWord,
  { replacement = "______" } = {}
) {
  const sentence = typeof example === "string" ? example.trim() : "";
  const word = typeof targetWord === "string" ? targetWord.trim() : "";
  if (!sentence || !word) return sentence;

  // Match exact word/phrase first (case-insensitive)
  const exactRegex = new RegExp(`\\b${escapeRegExp(word)}\\b`, "gi");
  let masked = sentence.replace(exactRegex, replacement);

  // Also mask common single-word inflections (e.g., sustain -> sustainable/sustained/sustaining,
  // decide -> decided/deciding, study -> studies/studied) when the word is >= 4 chars.
  if (!word.includes(" ") && word.length >= 4) {
    const stem =
      word.endsWith("e") || word.endsWith("y") ? word.slice(0, -1) : word;
    if (stem.length >= 3) {
      const inflectionRegex = new RegExp(
        `\\b${escapeRegExp(stem)}[a-z]{0,5}\\b`,
        "gi"
      );
      masked = masked.replace(inflectionRegex, (match) =>
        match.toLowerCase().startsWith(stem.toLowerCase()) ? replacement : match
      );
    }
  }

  return masked;
}

/**
 * Build a non-spoiler character hint for Fill-in vocabulary practice so synonyms
 * do not ambush the learner (e.g., "sustainable" -> "s _ _ _ _ _ _ _ _ _ e (11 chữ cái)").
 */
export function buildWordHint(targetWord) {
  const word = typeof targetWord === "string" ? targetWord.trim() : "";
  if (!word) return "";

  const tokens = word.split(/\s+/);
  const maskedTokens = tokens.map((token) => {
    if (token.length <= 2) return `${token[0]}${" _".repeat(Math.max(0, token.length - 1))}`;
    if (token.length <= 4) {
      return `${token[0]}${" _".repeat(token.length - 1)}`;
    }
    return `${token[0]}${" _".repeat(token.length - 2)} ${token[token.length - 1]}`;
  });

  const letterCount = word.replace(/\s+/g, "").length;
  return `${maskedTokens.join("   ")} (${letterCount} ký tự)`;
}

function fisherYatesShuffle(items, rng = Math.random) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Build up to 4 unique, shuffled multiple-choice options for the vocabulary item at `targetIndex`.
 * Uses Fisher-Yates across the entire pool instead of slicing the first 3 entries.
 */
export function buildVocabMultipleChoiceOptions(
  vocabList,
  targetIndex,
  rng = Math.random
) {
  const list = Array.isArray(vocabList) ? vocabList : [];
  const target = list[targetIndex];
  if (!target?.word) return [];

  const targetLower = target.word.trim().toLowerCase();
  const seen = new Set([targetLower]);
  const distractorPool = [];

  for (let i = 0; i < list.length; i++) {
    if (i === targetIndex) continue;
    const candidate = String(list[i]?.word || "").trim();
    if (!candidate) continue;
    const key = candidate.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    distractorPool.push(candidate);
  }

  const chosenDistractors = fisherYatesShuffle(distractorPool, rng).slice(0, 3);
  return fisherYatesShuffle([target.word.trim(), ...chosenDistractors], rng);
}

export function normalizeVocabAnswer(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.!?]+$/, "");
}

export function isVocabAnswerMatch(userInput, targetWord) {
  const left = normalizeVocabAnswer(userInput);
  const right = normalizeVocabAnswer(targetWord);
  return left.length > 0 && left === right;
}

/**
 * Compute character-level spelling diff between learner's attempt and the target word
 * using LCS alignment so missed letters and extra/wrong letters are clearly highlighted.
 */
export function buildSpellingDiff(userInput, targetWord) {
  const typed = normalizeVocabAnswer(userInput);
  const expected = normalizeVocabAnswer(targetWord);
  const m = typed.length;
  const n = expected.length;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (typed[i] === expected[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const userChars = [];
  const expectedChars = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (typed[i] === expected[j]) {
      userChars.push({ char: typed[i], status: "match" });
      expectedChars.push({ char: expected[j], status: "match" });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      userChars.push({ char: typed[i], status: "extra" });
      i += 1;
    } else {
      expectedChars.push({ char: expected[j], status: "missing" });
      j += 1;
    }
  }
  while (i < m) {
    userChars.push({ char: typed[i], status: "extra" });
    i += 1;
  }
  while (j < n) {
    expectedChars.push({ char: expected[j], status: "missing" });
    j += 1;
  }

  return { userChars, expectedChars };
}

/**
 * Build up to 4 unique Vietnamese meaning options for English -> Vietnamese MCQ.
 */
export function buildVocabMeaningOptions(
  pool,
  targetWordObj,
  rng = Math.random
) {
  const list = Array.isArray(pool) ? pool : [];
  const targetMeaning = String(targetWordObj?.meaning || "").trim();
  if (!targetMeaning) return [];

  const targetLower = targetMeaning.toLowerCase();
  const seen = new Set([targetLower]);
  const distractors = [];

  for (const item of list) {
    const m = String(item?.meaning || "").trim();
    if (!m) continue;
    const key = m.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    distractors.push(m);
  }

  const picked = fisherYatesShuffle(distractors, rng).slice(0, 3);
  if (picked.length === 0) return [];
  return fisherYatesShuffle([targetMeaning, ...picked], rng);
}

/**
 * Build a 1-click automatic mixed review queue over a user's own vocabulary list.
 * Rotates across 4 distinct modes (mcq_en_vi, mcq_vi_en, fill, dictation) without
 * requiring any user configuration, and gracefully degrades if the pool is tiny (< 2 words).
 */
export function buildSmartReviewQueue(
  words,
  distractorPool = [],
  { maxItems = 20, modeFilter = "mixed", rng = Math.random } = {}
) {
  const validWords = (Array.isArray(words) ? words : []).filter(
    (w) => w?.word && String(w.word).trim().length > 0
  );
  if (validWords.length === 0) return [];

  // Deduplicate combined distractor pool by lowercase word
  const combinedPool = [];
  const seenWords = new Set();
  for (const item of [...validWords, ...(Array.isArray(distractorPool) ? distractorPool : [])]) {
    const key = String(item?.word || "").trim().toLowerCase();
    if (!key || seenWords.has(key)) continue;
    seenWords.add(key);
    combinedPool.push(item);
  }

  const shuffled = fisherYatesShuffle(validWords, rng).slice(0, maxItems);
  const baseRotation = ["mcq_en_vi", "fill", "mcq_vi_en", "dictation"];
  const allowedModes = new Set(["mcq_en_vi", "mcq_vi_en", "fill", "dictation"]);

  return shuffled.map((vocab, idx) => {
    const preferred = allowedModes.has(modeFilter)
      ? modeFilter
      : baseRotation[idx % baseRotation.length];
    const hasMeaning = Boolean(String(vocab.meaning || "").trim());

    let mode = preferred;
    let options = [];

    if (mode === "mcq_en_vi") {
      options = hasMeaning ? buildVocabMeaningOptions(combinedPool, vocab, rng) : [];
      if (options.length < 2) {
        mode = hasMeaning ? "fill" : "dictation";
        options = [];
      }
    } else if (mode === "mcq_vi_en") {
      const targetIdx = combinedPool.findIndex(
        (x) => String(x.word).trim().toLowerCase() === String(vocab.word).trim().toLowerCase()
      );
      options =
        hasMeaning && targetIdx >= 0
          ? buildVocabMultipleChoiceOptions(combinedPool, targetIdx, rng)
          : [];
      if (options.length < 2) {
        mode = hasMeaning ? "fill" : "dictation";
        options = [];
      }
    } else if (mode === "fill" && !hasMeaning) {
      mode = "dictation";
    }

    return {
      id: `${vocab.idVocab || vocab.word}-${idx}`,
      vocab,
      mode,
      options,
      isRetry: false,
    };
  });
}
