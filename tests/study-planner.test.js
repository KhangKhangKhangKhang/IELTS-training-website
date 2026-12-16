import assert from "node:assert/strict";
import test from "node:test";
import {
  getStudyDateKey,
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
