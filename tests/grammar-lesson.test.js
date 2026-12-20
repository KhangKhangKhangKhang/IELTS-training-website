import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeLessonPayload,
  parseExplanationBlocks,
  loadPracticeQueue,
} from "../src/lib/grammarLesson.js";

test("normalizeLessonPayload unwraps envelope and normalizes examples & mixed commonMistakes", () => {
  const payload = {
    status: 200,
    data: {
      idGrammar: "conditionals",
      title: "Conditionals",
      explanation: "Câu điều kiện:\n\n• Type 1\n• Type 2",
      level: "Low",
      cefr: "A2",
      examples: [
        { sentence: "  If it rains, I will stay home. ", note: " Type 1 " },
        { sentence: "   ", note: "blank" },
      ],
      commonMistakes: [
        {
          type: "error_correction",
          wrong: "If I was you, I would help.",
          correct: "If I were you, I would help.",
          explanation: "Use were.",
        },
        {
          mistake: "If she studied, she will pass.",
          correction: "If she studied, she would pass.",
          type: null,
        },
        {
          wrong: "If it will rain, stay home.",
          right: "If it rains, stay home.",
          type: "",
        },
        {
          type: "cloze",
          sentence: "If it ___ tomorrow...",
          answer: "rains",
        },
        {
          wrong: "Same sentence",
          right: "Same sentence",
        },
      ],
      exerciseCount: 6,
      dueCount: 2,
      progress: {
        proficiency: "MEDIUM",
        totalAttempts: 3,
        correctCount: 2,
        wrongCount: 1,
        accuracy: 67,
        violations: 1,
        percentage: 50,
      },
    },
  };

  const normalized = normalizeLessonPayload(payload);
  assert.equal(normalized.idGrammar, "conditionals");
  assert.equal(normalized.cefr, "A2");
  assert.equal(normalized.exerciseCount, 6);
  assert.equal(normalized.dueCount, 2);
  assert.deepEqual(normalized.examples, [
    { sentence: "If it rains, I will stay home.", note: "Type 1" },
  ]);
  assert.deepEqual(normalized.commonMistakes, [
    {
      wrong: "If I was you, I would help.",
      right: "If I were you, I would help.",
      explanation: "Use were.",
    },
    {
      wrong: "If she studied, she will pass.",
      right: "If she studied, she would pass.",
    },
    {
      wrong: "If it will rain, stay home.",
      right: "If it rains, stay home.",
    },
  ]);
  assert.equal(normalized.progress.accuracy, 67);
  assert.equal(normalized.progress.percentage, 50);
});

test("normalizeLessonPayload defaults missing fields safely and handles null input", () => {
  assert.equal(normalizeLessonPayload(null), null);

  const minimal = normalizeLessonPayload({
    idGrammar: "tenses",
    title: "Verb Tenses",
    explanation: "Overview",
    examples: "{malformed json",
    commonMistakes: null,
  });

  assert.equal(minimal.idGrammar, "tenses");
  assert.equal(minimal.cefr, "B1");
  assert.equal(minimal.exerciseCount, 0);
  assert.equal(minimal.dueCount, 0);
  assert.deepEqual(minimal.examples, []);
  assert.deepEqual(minimal.commonMistakes, []);
  assert.deepEqual(minimal.progress, {
    proficiency: "UNKNOWN",
    totalAttempts: 0,
    correctCount: 0,
    wrongCount: 0,
    accuracy: 0,
    violations: 0,
    percentage: 0,
  });
});

test("parseExplanationBlocks splits paragraphs and bullet lists cleanly", () => {
  const text =
    "Giới thiệu chung:\n\n• Ý một\n• Ý hai\n  - Ý con\n\nMẹo IELTS: Áp dụng trong Task 2.";
  const blocks = parseExplanationBlocks(text);

  assert.deepEqual(blocks, [
    { type: "paragraph", text: "Giới thiệu chung:" },
    { type: "list", items: ["Ý một", "Ý hai", "Ý con"] },
    { type: "paragraph", text: "Mẹo IELTS: Áp dụng trong Task 2." },
  ]);
  assert.deepEqual(parseExplanationBlocks(""), []);
});

test("loadPracticeQueue falls back to normal practice when due-reviews fails or is empty", async () => {
  const normal = [{ id: "ex-1", idGrammar: "g1", type: "cloze", content: {} }];

  // 1. Due API throws -> falls back to normal practice with dueMode=false
  const onError = await loadPracticeQueue({
    preferDue: true,
    userId: "u1",
    fetchDue: async () => {
      throw new Error("network error");
    },
    fetchPractice: async () => ({ data: normal }),
  });
  assert.equal(onError.dueMode, false);
  assert.equal(onError.dueCount, 0);
  assert.deepEqual(onError.queue, normal);

  // 2. Due API returns empty -> falls back to normal practice with dueMode=false
  const onEmpty = await loadPracticeQueue({
    preferDue: true,
    userId: "u1",
    fetchDue: async () => ({ data: [] }),
    fetchPractice: async () => ({ data: normal }),
  });
  assert.equal(onEmpty.dueMode, false);
  assert.equal(onEmpty.dueCount, 0);
  assert.deepEqual(onEmpty.queue, normal);

  // 3. Due API returns items -> enters dueMode=true without calling fetchPractice
  let practiceCalled = false;
  const dueItems = [{ id: "due-1", idGrammar: "g1", type: "cloze", content: {} }];
  const onDue = await loadPracticeQueue({
    preferDue: true,
    userId: "u1",
    fetchDue: async () => ({ data: dueItems }),
    fetchPractice: async () => {
      practiceCalled = true;
      return { data: normal };
    },
  });
  assert.equal(onDue.dueMode, true);
  assert.equal(onDue.dueCount, 1);
  assert.deepEqual(onDue.queue, dueItems);
  assert.equal(practiceCalled, false);
});
