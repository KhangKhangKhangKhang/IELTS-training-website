import assert from "node:assert/strict";
import test from "node:test";
import { getAsyncGradingState } from "../src/lib/asyncGradingResult.js";

const task1 = { idWritingTask: "task1", taskType: "TASK1" };
const task2 = { idWritingTask: "task2", taskType: "TASK2" };
const writing = (bandScore, submissions) => ({
  bandScore,
  test: { testType: "WRITING", writingTasks: [task1, task2] },
  writingSubmissions: submissions,
});
const submission = (idWritingTask, aiGradingStatus, aiOverallScore) => ({
  idWritingTask, aiGradingStatus, aiOverallScore,
});

test("starts polling from the first pending response and keeps polling during a regrade", () => {
  const items = [submission("task1", "PENDING", null)];
  assert.equal(getAsyncGradingState(writing(0, items)), "pending");
  assert.equal(getAsyncGradingState(writing(6, items)), "pending");
});

test("keeps polling after parts finish until the aggregate Writing band arrives", () => {
  const items = [submission("task1", "COMPLETED", 6), submission("task2", "COMPLETED", 7.5)];
  assert.equal(getAsyncGradingState(writing(0, items)), "pending");
  assert.equal(getAsyncGradingState(writing(7, items)), "ready");
});

test("keeps polling for Speaking when its parts finish before its aggregate", () => {
  const result = {
    test: { testType: "SPEAKING" },
    speakingSubmissions: [{ idSpeakingTask: "part1", aiGradingStatus: "COMPLETED", aiOverallScore: 6 }],
  };
  assert.equal(getAsyncGradingState({ ...result, bandScore: 0 }), "pending");
  assert.equal(getAsyncGradingState({ ...result, bandScore: 6 }), "ready");
});

test("stops for a genuine zero band, all failed submissions, and synchronous Reading", () => {
  assert.equal(getAsyncGradingState(writing(0, [submission("task1", "COMPLETED", 0.5)])), "ready");
  assert.equal(getAsyncGradingState(writing(0, [submission("task1", "FAILED", 0)])), "failed");
  assert.equal(getAsyncGradingState({ bandScore: 0, test: { testType: "READING" } }), "ready");
});

test("keeps polling until a stale positive band is replaced after regrading", () => {
  const items = [submission("task1", "FAILED", 0), submission("task2", "COMPLETED", 7.5)];
  assert.equal(getAsyncGradingState(writing(6, items)), "pending");
  assert.equal(getAsyncGradingState(writing(5, items)), "ready");
});
