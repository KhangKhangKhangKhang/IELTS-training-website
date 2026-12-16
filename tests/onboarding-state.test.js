import assert from "node:assert/strict";
import test from "node:test";
import {
  dismissOnboarding,
  getAssessmentProgress,
  getRoleHomePath,
  hasCompletedAnyAssessment,
  isOnboardingDismissed,
  isTourCompleted,
  markTourCompleted,
  pickStarterTestsBySkill,
  shouldAutoLaunchOnboarding,
  shouldAutoLaunchTour,
} from "../src/lib/onboardingState.js";

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test("getRoleHomePath redirects each role to its proper home route", () => {
  assert.equal(getRoleHomePath("ADMIN"), "/admin/dashboard");
  assert.equal(getRoleHomePath("GIAOVIEN"), "/teacher/homepage");
  assert.equal(getRoleHomePath("USER"), "/homepage");
  assert.equal(getRoleHomePath(undefined), "/homepage");
});

test("getAssessmentProgress computes accuracy milestones from 0/4 to 4/4", () => {
  const empty = getAssessmentProgress({
    READING: { band: null },
    LISTENING: { band: null },
    WRITING: { band: null },
    SPEAKING: { band: null },
  });
  assert.equal(empty.assessedCount, 0);
  assert.equal(empty.accuracyPercent, 0);
  assert.equal(empty.hasAnyAssessment, false);
  assert.equal(empty.isFullyAssessed, false);
  assert.equal(empty.nextRecommendedSkill, "READING");
  assert.deepEqual(empty.missingSkills, ["READING", "LISTENING", "WRITING", "SPEAKING"]);

  const one = getAssessmentProgress({
    READING: { band: 6.5 },
    LISTENING: { band: null },
    WRITING: { band: null },
    SPEAKING: { band: null },
  });
  assert.equal(one.assessedCount, 1);
  assert.equal(one.accuracyPercent, 40);
  assert.equal(one.hasAnyAssessment, true);
  assert.equal(one.nextRecommendedSkill, "LISTENING");

  const zeroBandFinished = getAssessmentProgress({
    READING: { band: null },
    LISTENING: { band: 0 },
    WRITING: { band: null },
    SPEAKING: { band: null },
  });
  assert.equal(zeroBandFinished.assessedCount, 1);
  assert.equal(zeroBandFinished.accuracyPercent, 40);
  assert.equal(zeroBandFinished.skills.LISTENING.assessed, true);
  assert.equal(zeroBandFinished.skills.LISTENING.band, 0);

  const two = getAssessmentProgress({
    READING: { band: 6.5 },
    LISTENING: { band: 6.0 },
  });
  assert.equal(two.accuracyPercent, 65);
  assert.equal(two.nextRecommendedSkill, "WRITING");

  const three = getAssessmentProgress({
    READING: { band: 6.5 },
    LISTENING: { band: 6.0 },
    WRITING: { band: 6.0 },
  });
  assert.equal(three.accuracyPercent, 85);
  assert.equal(three.nextRecommendedSkill, "SPEAKING");

  const full = getAssessmentProgress({
    READING: { band: 6.5 },
    LISTENING: { band: 6.0 },
    WRITING: { band: 6.0 },
    SPEAKING: { band: 5.5 },
  });
  assert.equal(full.assessedCount, 4);
  assert.equal(full.accuracyPercent, 100);
  assert.equal(full.isFullyAssessed, true);
  assert.deepEqual(full.missingSkills, []);
});

test("shouldAutoLaunchOnboarding scopes dismissal per idUser and only triggers for unassessed USER", () => {
  const storage = createMemoryStorage();
  const emptyStatus = {
    READING: { band: null },
    LISTENING: { band: null },
    WRITING: { band: null },
    SPEAKING: { band: null },
  };
  const userA = { idUser: "user-a", role: "USER" };
  const userB = { idUser: "user-b", role: "USER" };

  assert.equal(shouldAutoLaunchOnboarding({ user: userA, skillStatus: emptyStatus, storage }), true);
  assert.equal(shouldAutoLaunchOnboarding({ user: { idUser: "adm", role: "ADMIN" }, skillStatus: emptyStatus, storage }), false);
  assert.equal(shouldAutoLaunchOnboarding({ user: { idUser: "tch", role: "GIAOVIEN" }, skillStatus: emptyStatus, storage }), false);

  dismissOnboarding(userA.idUser, storage);
  assert.equal(isOnboardingDismissed(userA.idUser, storage), true);
  assert.equal(shouldAutoLaunchOnboarding({ user: userA, skillStatus: emptyStatus, storage }), false);
  // Switching to a different account on the same browser still launches onboarding
  assert.equal(shouldAutoLaunchOnboarding({ user: userB, skillStatus: emptyStatus, storage }), true);

  // User with at least 1 assessed skill skips auto-onboarding
  const assessedStatus = { ...emptyStatus, READING: { band: 6.0 } };
  assert.equal(hasCompletedAnyAssessment(assessedStatus), true);
  assert.equal(shouldAutoLaunchOnboarding({ user: userB, skillStatus: assessedStatus, storage }), false);
});

test("shouldAutoLaunchTour runs once per USER idUser until marked completed", () => {
  const storage = createMemoryStorage();
  const userA = { idUser: "user-a", role: "USER" };
  const userB = { idUser: "user-b", role: "USER" };

  assert.equal(shouldAutoLaunchTour({ user: userA, storage }), true);
  assert.equal(shouldAutoLaunchTour({ user: { idUser: "adm", role: "ADMIN" }, storage }), false);

  markTourCompleted(userA.idUser, storage);
  assert.equal(isTourCompleted(userA.idUser, storage), true);
  assert.equal(shouldAutoLaunchTour({ user: userA, storage }), false);
  assert.equal(shouldAutoLaunchTour({ user: userB, storage }), true);
});

test("pickStarterTestsBySkill prefers real IELTS mock tests over dev junk tests and normalizes durations", () => {
  const sampleTests = [
    { idTest: "junk-1", title: "123", testType: "READING", level: "Mid", duration: 60, numberQuestion: 40 },
    { idTest: "junk-2", title: "Reading-Test-Save-Race", testType: "READING", level: "Low", duration: 60, numberQuestion: 5 },
    { idTest: "real-r", title: "IELTS Academic Reading Mock Test 1", testType: "READING", level: "Mid", duration: 3600, numberQuestion: 13 },
    { idTest: "junk-l", title: "123", testType: "LISTENING", level: "Mid", duration: 60, numberQuestion: 40 },
    { idTest: "real-l", title: "IELTS Listening Mock Test 1", testType: "LISTENING", level: "Mid", duration: 1800, numberQuestion: 8 },
    { idTest: "junk-w", title: "123", testType: "WRITING", level: "Mid", duration: 60, numberQuestion: 2 },
    { idTest: "real-w", title: "IELTS Academic Writing Mock Test 1", testType: "WRITING", level: "Mid", duration: 3600, numberQuestion: 2 },
    { idTest: "real-s", title: "IELTS Speaking Mock Test 1", testType: "SPEAKING", level: "Mid", duration: 900, numberQuestion: 9 },
  ];

  const picked = pickStarterTestsBySkill(sampleTests);
  assert.equal(picked.READING.idTest, "real-r");
  assert.equal(picked.READING.durationMinutes, 60);
  assert.equal(picked.LISTENING.idTest, "real-l");
  assert.equal(picked.LISTENING.durationMinutes, 30);
  assert.equal(picked.WRITING.idTest, "real-w");
  assert.equal(picked.WRITING.durationMinutes, 60);
  assert.equal(picked.SPEAKING.idTest, "real-s");
  assert.equal(picked.SPEAKING.durationMinutes, 15);
});
