import test from "node:test";
import assert from "node:assert/strict";
import {
  buildWritingReviewModel,
  buildSpeakingReviewModel,
  buildObjectiveReviewRows,
} from "../src/lib/testResultReviewModel.js";

test("buildWritingReviewModel splits Task 1 and Task 2 and averages 4 criteria", () => {
  const data = {
    test: {
      writingTasks: [
        { idWritingTask: "w1", taskType: "TASK1", title: "Bar chart", instructions: "Describe chart" },
        { idWritingTask: "w2", taskType: "TASK2", title: "Education essay", instructions: "Discuss both views" },
      ],
    },
  };
  const submissions = [
    {
      idWritingSubmission: "s1",
      idWritingTask: "w1",
      submissionText: "One two three four",
      aiOverallScore: 7.0,
      aiDetailedFeedback: {
        taskAchievement: { score: 7.0, comment: "Good overview" },
        coherenceAndCohesion: { score: 7.0, comment: "Clear" },
        lexicalResource: { score: 6.5, comment: "Nice vocab" },
        grammaticalRangeAndAccuracy: { score: 7.0, comment: "Solid grammar" },
        generalFeedback: "Task 1 solid.",
        detailedCorrections: [{ criterion: "GRA", original: "was go", corrected: "went", explanation: "Past tense" }],
      },
    },
    {
      idWritingSubmission: "s2",
      idWritingTask: "w2",
      submissionText: "Essay body text here now",
      aiOverallScore: 6.0,
      aiDetailedFeedback: {
        taskAchievement: { score: 6.0, comment: "Needs examples" },
        coherenceAndCohesion: { score: 6.0, comment: "Okay flow" },
        lexicalResource: { score: 6.5, comment: "Adequate" },
        grammaticalRangeAndAccuracy: { score: 6.0, comment: "Some errors" },
        generalFeedback: "Task 2 okay.",
      },
    },
  ];

  const model = buildWritingReviewModel(data, submissions);
  assert.equal(model.tasks.length, 2);
  assert.equal(model.tasks[0].label, "Task 1");
  assert.equal(model.tasks[0].wordCount, 4);
  assert.equal(model.tasks[0].corrections.length, 1);
  assert.equal(model.tasks[1].label, "Task 2");
  assert.equal(model.averageCriteria.length, 4);
  assert.equal(model.averageCriteria[0].score, 6.5);
});

test("buildSpeakingReviewModel averages criteria and preserves per-part audio and transcript", () => {
  const data = {
    test: {
      speakingTasks: [
        { idSpeakingTask: "sp1", part: "PART1", title: "Hometown" },
        { idSpeakingTask: "sp2", part: "PART2", title: "Memorable trip" },
      ],
    },
  };
  const submissions = [
    {
      idSpeakingSubmission: "sub1",
      idSpeakingTask: "sp1",
      audioUrl: "https://cdn.test/p1.wav",
      transcript: "I live in Ho Chi Minh City.",
      aiOverallScore: 6.5,
      aiDetailedFeedback: {
        scoreBasis: "acoustic_and_transcript",
        fluencyAndCoherence: { score: 6.5, comment: "Smooth" },
        lexicalResource: { score: 6.5, comment: "Natural" },
        grammaticalRangeAndAccuracy: { score: 6.0, comment: "Good" },
        pronunciation: { score: 7.0, comment: "Clear" },
      },
    },
    {
      idSpeakingSubmission: "sub2",
      idSpeakingTask: "sp2",
      audioUrl: "https://cdn.test/p2.wav",
      transcript: "Last summer I visited Da Lat.",
      aiOverallScore: 5.5,
      aiDetailedFeedback: {
        scoreBasis: "transcript_only",
        fluencyAndCoherence: { score: 5.5, comment: "Hesitant" },
        lexicalResource: { score: 5.5, comment: "Basic" },
        grammaticalRangeAndAccuracy: { score: 6.0, comment: "Okay" },
        pronunciation: null,
      },
    },
  ];

  const model = buildSpeakingReviewModel(data, submissions);
  assert.equal(model.parts.length, 2);
  assert.equal(model.parts[0].audioUrl, "https://cdn.test/p1.wav");
  assert.equal(model.hasTranscriptEstimate, true);
  const pronAvg = model.averageCriteria.find((c) => c.key === "pronunciation");
  assert.equal(pronAvg.score, 7.0);
});

test("buildObjectiveReviewRows maps question content, user answer, and correct answer without UUIDs", () => {
  const data = {
    userAnswers: [
      { idQuestion: "uuid-q1", answerPayload: { selectedIndexes: [1] }, isCorrect: true },
      { idQuestion: "uuid-q2", answerText: "FALSE", isCorrect: false },
    ],
    test: {
      parts: [
        {
          namePart: "Passage 1",
          questionGroups: [
            {
              questionType: "MULTIPLE_CHOICE",
              questions: [
                {
                  idQuestion: "uuid-q1",
                  questionNumber: 1,
                  content: "What is the main topic?",
                  questionType: "MULTIPLE_CHOICE",
                  metadata: {
                    options: [{ text: "History" }, { text: "Climate" }],
                    correctOptionIndexes: [1],
                  },
                },
                {
                  idQuestion: "uuid-q2",
                  questionNumber: 2,
                  content: "Solar energy is free.",
                  questionType: "TRUE_FALSE_NOT_GIVEN",
                  metadata: { correctAnswer: "TRUE" },
                },
                {
                  idQuestion: "uuid-q3",
                  questionNumber: 3,
                  content: "Fill the missing word.",
                  questionType: "SENTENCE_COMPLETION",
                  metadata: { acceptedAnswers: ["humidity"] },
                },
              ],
            },
          ],
        },
      ],
    },
  };

  const rows = buildObjectiveReviewRows(data);
  assert.equal(rows.length, 3);
  assert.equal(rows[0].questionNumber, 1);
  assert.equal(rows[0].status, "correct");
  assert.equal(rows[0].userAnswer, "B. Climate");
  assert.equal(rows[0].correctAnswer, "B. Climate");

  assert.equal(rows[1].status, "incorrect");
  assert.equal(rows[1].userAnswer, "FALSE");
  assert.equal(rows[1].correctAnswer, "TRUE");

  assert.equal(rows[2].status, "unanswered");
  assert.equal(rows[2].correctAnswer, "humidity");
});
