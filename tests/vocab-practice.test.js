import test from "node:test";
import assert from "node:assert/strict";
import {
  buildFirstLetterBlank,
  buildSmartReviewQueue,
  buildSpellingDiff,
  buildVocabMeaningOptions,
  buildVocabMultipleChoiceOptions,
  buildWordHint,
  isVocabAnswerMatch,
  maskTargetWordInExample,
} from "../src/lib/vocabPractice.js";

test("maskTargetWordInExample hides exact word and inflections without leaking answer", () => {
  assert.equal(
    maskTargetWordInExample(
      "We need sustainable development for future generations.",
      "sustainable"
    ),
    "We need ______ development for future generations."
  );

  assert.equal(
    maskTargetWordInExample(
      "The company decided to expand after deciding the budget.",
      "decide"
    ),
    "The company ______ to expand after ______ the budget."
  );

  assert.equal(
    maskTargetWordInExample("Take part in community activities.", "take part in"),
    "______ community activities."
  );
});

test("buildWordHint exposes first/last clue and character length without revealing full word", () => {
  const hint = buildWordHint("sustainable");
  assert.ok(hint.startsWith("s _"));
  assert.ok(hint.includes("e (11 ký tự)"));
  assert.ok(!hint.includes("sustainable"));
});

test("buildVocabMultipleChoiceOptions produces 4 unique options containing the target word", () => {
  const pool = [
    { idVocab: "1", word: "mitigate" },
    { idVocab: "2", word: "alleviate" },
    { idVocab: "3", word: "exacerbate" },
    { idVocab: "4", word: "proliferate" },
    { idVocab: "5", word: "ubiquitous" },
    { idVocab: "6", word: "mitigate" }, // duplicate
  ];

  const opts = buildVocabMultipleChoiceOptions(pool, 4, () => 0.42);
  assert.equal(opts.length, 4);
  assert.ok(opts.includes("ubiquitous"));
  assert.equal(new Set(opts.map((o) => o.toLowerCase())).size, 4);
});

test("isVocabAnswerMatch normalizes whitespace, casing, and trailing punctuation", () => {
  assert.equal(isVocabAnswerMatch("  Sustainable. ", "sustainable"), true);
  assert.equal(isVocabAnswerMatch("take   part in", "take part in"), true);
  assert.equal(isVocabAnswerMatch("   ", "sustainable"), false);
});

test("buildSpellingDiff pinpoints missing, extra, and transposed letters cleanly", () => {
  const missing = buildSpellingDiff("enviroment", "environment");
  assert.equal(
    missing.expectedChars.filter((c) => c.status === "missing").map((c) => c.char).join(""),
    "n"
  );
  assert.equal(
    missing.userChars.every((c) => c.status === "match"),
    true
  );

  const extra = buildSpellingDiff("accommoddate", "accommodate");
  assert.equal(
    extra.userChars.filter((c) => c.status === "extra").map((c) => c.char).join(""),
    "d"
  );
  assert.equal(
    extra.expectedChars.every((c) => c.status === "match"),
    true
  );

  const exact = buildSpellingDiff("Resilience", "resilience");
  assert.equal(exact.userChars.every((c) => c.status === "match"), true);
  assert.equal(exact.expectedChars.every((c) => c.status === "match"), true);
});

test("buildSmartReviewQueue auto-mixes all 4 modes and borrows distractors for small topics", () => {
  const smallTopic = [
    { idVocab: "1", word: "climate", meaning: "khí hậu" },
    { idVocab: "2", word: "erosion", meaning: "sự xói mòn" },
    { idVocab: "3", word: "drought", meaning: "hạn hán" },
    { idVocab: "4", word: "glacier", meaning: "sông băng" },
  ];
  const extraSaved = [
    { idVocab: "5", word: "tuition", meaning: "học phí" },
    { idVocab: "6", word: "syllabus", meaning: "đề cương" },
  ];

  const queue = buildSmartReviewQueue(smallTopic, extraSaved, { rng: () => 0.35 });
  assert.equal(queue.length, 4);
  assert.deepEqual(
    queue.map((q) => q.mode),
    ["mcq_en_vi", "fill", "mcq_vi_en", "dictation"]
  );
  assert.equal(queue[0].options.length, 4);
  assert.ok(queue[0].options.includes(queue[0].vocab.meaning));
  assert.equal(queue[2].options.length, 4);
  assert.ok(queue[2].options.includes(queue[2].vocab.word));

  // Single-word topic degrades cleanly without broken MCQ options
  const singleQueue = buildSmartReviewQueue([smallTopic[0]], [], { rng: () => 0.5 });
  assert.equal(singleQueue.length, 1);
  assert.equal(singleQueue[0].mode, "fill");
  assert.equal(buildVocabMeaningOptions([smallTopic[0]], smallTopic[0]).length, 0);

  // Explicit modeFilter locks all items to the selected mode
  const dictationOnly = buildSmartReviewQueue(smallTopic, extraSaved, {
    modeFilter: "dictation",
    rng: () => 0.5,
  });
  assert.equal(dictationOnly.every((q) => q.mode === "dictation"), true);

  // First-letter blank eliminates synonym ambiguity without leaking the answer
  assert.equal(buildFirstLetterBlank("sustainable"), "s__________ (11)");
  assert.equal(
    maskTargetWordInExample(
      "Governments invest in sustainable farming.",
      "sustainable",
      { replacement: buildFirstLetterBlank("sustainable") }
    ),
    "Governments invest in s__________ (11) farming."
  );
});
