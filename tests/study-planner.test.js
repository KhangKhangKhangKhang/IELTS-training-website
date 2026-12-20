import assert from "node:assert/strict";
import test from "node:test";
import {
  buildStudyTaskRoute,
  getStudyDateKey,
  getStudyTaskStatus,
  isStudyTaskCompleted,
  needsStudyPlan,
  STUDY_ASSESSMENT_ROUTE,
} from "../src/lib/studyPlannerState.js";

test("assessment opens the catalogue, where the learner can select a real test", () => {
  assert.equal(STUDY_ASSESSMENT_ROUTE, "/test");
});

test("an assessed learner without a band target or exam date can create a plan", () => {
  assert.equal(needsStudyPlan({ currentBand: 6, targetBand: null, daysUntilExam: null }), true);
  assert.equal(needsStudyPlan({ currentBand: 6, targetBand: 7, daysUntilExam: null }), true);
});

test("a rest day does not reopen plan creation and an unassessed learner sees assessment first", () => {
  assert.equal(needsStudyPlan({
    currentBand: 6, targetBand: 7, daysUntilExam: 30, dailyTasks: [],
  }), false);
  assert.equal(needsStudyPlan({ currentBand: null, dailyTasks: [] }), false);
  assert.equal(needsStudyPlan(null), false);
});

test("toggling completion follows the latest completion map in both directions", () => {
  const previousPlanTask = { type: "READING", completed: false };
  const afterMarking = { READING: { completed: true } };
  assert.equal(!isStudyTaskCompleted(previousPlanTask, afterMarking), false);

  const completedPlanTask = { type: "READING", completed: true };
  const afterUnmarking = { READING: { completed: false } };
  assert.equal(!isStudyTaskCompleted(completedPlanTask, afterUnmarking), true);
  assert.equal(isStudyTaskCompleted(completedPlanTask, {}), true);
});


test("the frontend uses the Vietnam calendar at the UTC date boundary", () => {
  assert.equal(getStudyDateKey(new Date("2026-12-05T17:15:00Z")), "2026-12-06");
});

test("buildStudyTaskRoute forwards skill, questionType, focusPart, highlightTest and preserves direct routes", () => {
  assert.equal(
    buildStudyTaskRoute({
      type: "READING",
      route: "/test",
      routeParams: {
        skill: "reading",
        questionType: "MATCHING_HEADING",
        focusPart: 3,
        recommendedTestId: "test-123",
      },
    }),
    "/test?skill=reading&questionType=MATCHING_HEADING&focusPart=3&highlightTest=test-123",
  );
  assert.equal(
    buildStudyTaskRoute({
      type: "LISTENING",
      route: "/test",
      routeParams: { skill: "listening", part: 2, questionType: "NOTE_COMPLETION" },
    }),
    "/test?skill=listening&questionType=NOTE_COMPLETION&focusPart=2",
  );
  assert.equal(
    buildStudyTaskRoute({
      type: "GRAMMAR",
      route: "/grammar/gram-1",
      routeParams: { idGrammar: "gram-1" },
    }),
    "/grammar/gram-1",
  );
  assert.equal(
    buildStudyTaskRoute({
      type: "SPEAKING",
      route: "/test/review/res-42",
      routeParams: { idTestResult: "res-42" },
    }),
    "/test/review/res-42",
  );
  assert.equal(
    buildStudyTaskRoute({
      type: "READING",
      route: "/vocab-daily/topic/topic-9",
      routeParams: { idTopic: "topic-9" },
    }),
    "/vocab-daily/topic/topic-9",
  );
  assert.equal(
    buildStudyTaskRoute({ type: "VOCABULARY", route: "/vocab-daily" }),
    "/vocab-daily",
  );
  assert.equal(
    buildStudyTaskRoute({ type: "GRAMMAR", route: "/grammar-practice" }),
    "/grammar-practice",
  );
});

test("getStudyTaskStatus distinguishes completed, needsImprovement (attempted < 60%), and not-started tasks", () => {
  const vocabTask = { type: "VOCABULARY", completed: false };
  assert.deepEqual(
    getStudyTaskStatus(vocabTask, {
      VOCABULARY: { completed: false, attempted: true, accuracy: 40, needsImprovement: true },
    }),
    { completed: false, attempted: true, accuracy: 40, needsImprovement: true },
  );
  assert.deepEqual(
    getStudyTaskStatus(vocabTask, {
      VOCABULARY: { completed: true, attempted: true, accuracy: 80, needsImprovement: false },
    }),
    { completed: true, attempted: true, accuracy: 80, needsImprovement: false },
  );
  assert.deepEqual(getStudyTaskStatus(vocabTask, {}), {
    completed: false,
    attempted: false,
    accuracy: null,
    needsImprovement: false,
  });
});
