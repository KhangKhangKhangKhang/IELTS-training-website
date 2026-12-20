import test from "node:test";
import assert from "node:assert/strict";
import {
  buildLegacyAnswerForAdapter,
  mapLegacyAnswersToSubmitItems,
  normalizeTestDataForLegacy,
  normalizeTestResultDataForLegacy,
} from "../src/services/contractAdapters.js";
import { buildAnswersMapForMagicpath, toMagicpathShape } from "../src/services/magicpathAdapter.js";
import { toggleExamChoice, remainingExamSeconds, examDurationSeconds, examDurationMinutes, examAttemptPath } from "../src/lib/examAttempt.js";

test("single and two-option answers produce arrays of selected indexes", () => {
  const single = toggleExamChoice([1], 2, 1);
  const multiple = toggleExamChoice([1], 2, 2);
  assert.deepEqual(
    mapLegacyAnswersToSubmitItems([
      buildLegacyAnswerForAdapter("single", single, "MULTIPLE_CHOICE"),
      buildLegacyAnswerForAdapter("multiple", multiple, "MULTIPLE_CHOICE"),
    ]).map((answer) => answer.answerPayload.selectedIndexes),
    [[2], [1, 2]],
  );
  assert.deepEqual(toggleExamChoice(multiple, 3, 2), [1, 2]);
  assert.deepEqual(toggleExamChoice(multiple, 1, 2), [2]);
});

test("remaining time comes from the saved start time across reloads", () => {
  const startedAt = "2026-12-07T00:00:00Z";
  assert.equal(remainingExamSeconds(startedAt, 1800, Date.parse(startedAt) + 65000), 1735);
  assert.equal(remainingExamSeconds(startedAt, 1800, Date.parse(startedAt) + 1800100), 0);
});

test("saved multi-choice answers and server selection count reach the player", () => {
  const draft = {
    idQuestion: "saved",
    answerType: "MULTIPLE_CHOICE",
    answerPayload: { selectedIndexes: [0, 2] },
  };
  const testData = {
    parts: [{
      questionGroups: [{
        questions: [{
          idQuestion: "saved",
          questionNumber: 1,
          questionType: "MULTIPLE_CHOICE",
          metadata: {
            selectionCount: 2,
            options: [{ text: "One" }, { text: "Two" }, { text: "Three" }],
          },
        }],
      }],
    }],
  };
  const answers = buildAnswersMapForMagicpath([draft]);
  const question = toMagicpathShape(normalizeTestDataForLegacy(testData), answers)
    .parts[0].questionGroups[0].questions[0];
  assert.deepEqual(question.userAnswer, [0, 2]);
  assert.equal(question.selectionCount, 2);

  const result = normalizeTestResultDataForLegacy({ test: testData, userAnswers: [draft] });
  assert.equal(result.userAnswer[0].userAnswer, "A. One, C. Three");
});

test("attempt URL identifies the exact resumable attempt and normalizes old durations", () => {
  assert.equal(examAttemptPath("old/test + retake"), "/doTest?attempt=old%2Ftest%20%2B%20retake");
  assert.equal(examDurationSeconds({ duration: 2400 }, 60), 2400);
  assert.equal(examDurationSeconds({ duration: 40 }, 60), 2400);
  assert.equal(examDurationMinutes({ duration: 1800 }), 30);
  assert.equal(examDurationMinutes({ duration: 3600 }), 60);
  assert.equal(examDurationMinutes({ duration: 40 }), 40);
  assert.equal(examDurationMinutes({}), null);
});
