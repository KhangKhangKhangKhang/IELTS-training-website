import test from "node:test";
import assert from "node:assert/strict";
import { buildTeacherScore } from "../src/lib/teacherGrading.js";

test("writing score includes the edited band and trimmed writing feedback", () => {
  assert.deepEqual(buildTeacherScore("WRITING", "7.5", {
    taskResponse: " Address the opposing view. ",
    lexicalResource: "Use more precise collocations.",
    generalFeedback: " Keep working on examples. ",
    pronunciation: "Not applicable",
  }), {
    bandScore: 7.5,
    feedback: {
      taskResponse: "Address the opposing view.",
      lexicalResource: "Use more precise collocations.",
      generalFeedback: "Keep working on examples.",
    },
  });
});

test("speaking score allows zero as an explicit band and uses the speaking rubric", () => {
  assert.deepEqual(buildTeacherScore("SPEAKING", "0", {
    pronunciation: "No intelligible response.",
    taskResponse: "Not applicable",
  }), {
    bandScore: 0,
    feedback: { pronunciation: "No intelligible response." },
  });
});

test("blank rubric, missing band and invalid band do not produce a score", () => {
  assert.equal(buildTeacherScore("WRITING", "7", { generalFeedback: "   " }), null);
  assert.equal(buildTeacherScore("WRITING", "", { generalFeedback: "Feedback" }), null);
  assert.equal(buildTeacherScore("WRITING", "9.5", { generalFeedback: "Feedback" }), null);
  assert.equal(buildTeacherScore("WRITING", "7.1", { generalFeedback: "Feedback" }), null);
});
