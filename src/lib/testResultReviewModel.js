const CRIT_LABEL = {
  TA: "Task Response",
  CC: "Coherence",
  LR: "Vocabulary",
  GRA: "Grammar",
  FC: "Fluency",
  P: "Pronunciation",
};

export const WRITING_CRITERIA_META = [
  { key: "taskAchievement", label: "Task Achievement / Response", short: "TA / TR", icon: "🎯" },
  { key: "coherenceAndCohesion", label: "Coherence & Cohesion", short: "CC", icon: "🔗" },
  { key: "lexicalResource", label: "Lexical Resource", short: "LR", icon: "📚" },
  { key: "grammaticalRangeAndAccuracy", label: "Grammatical Range & Accuracy", short: "GRA", icon: "✍️" },
];

export const SPEAKING_CRITERIA_META = [
  { key: "fluencyAndCoherence", label: "Fluency & Coherence", short: "FC", icon: "🗣️" },
  { key: "lexicalResource", label: "Lexical Resource", short: "LR", icon: "📚" },
  { key: "grammaticalRangeAndAccuracy", label: "Grammatical Range & Accuracy", short: "GRA", icon: "✍️" },
  { key: "pronunciation", label: "Pronunciation", short: "PR", icon: "🎤" },
];

export const QUESTION_TYPE_LABELS_VI = {
  TRUE_FALSE_NOT_GIVEN: "True / False / Not Given",
  YES_NO_NOT_GIVEN: "Yes / No / Not Given",
  MATCHING_HEADING: "Matching Heading",
  MATCHING_INFORMATION: "Matching Information",
  MATCHING_FEATURES: "Matching Features",
  MATCHING_SENTENCE_ENDINGS: "Matching Sentence Endings",
  SENTENCE_COMPLETION: "Sentence Completion",
  SUMMARY_COMPLETION: "Summary Completion",
  NOTE_COMPLETION: "Note Completion",
  TABLE_COMPLETION: "Table Completion",
  FLOW_CHART_COMPLETION: "Flow Chart Completion",
  DIAGRAM_LABELING: "Diagram Labeling",
  SHORT_ANSWER: "Short Answer",
  MULTIPLE_CHOICE: "Multiple Choice",
  FILL_BLANK: "Fill in the Blank",
};

function roundHalf(num) {
  return Math.round(num * 2) / 2;
}

function mapDetailedCorrections(fb, fallbackType) {
  const dc = fb?.detailedCorrections;
  if (!Array.isArray(dc)) return [];
  return dc.map((corr) => ({
    type: CRIT_LABEL[corr.criterion] || fallbackType,
    mistake: corr.original || "",
    correct: corr.corrected || corr.suggestion || "",
    explanation: corr.explanation || "",
  }));
}

function extractCriteriaFromFeedback(fb, metaList) {
  if (!fb || typeof fb !== "object" || Array.isArray(fb)) return [];
  const items = [];
  for (const meta of metaList) {
    const entry = fb[meta.key];
    if (entry && typeof entry === "object" && typeof entry.score === "number") {
      items.push({
        key: meta.key,
        name: meta.label,
        short: meta.short,
        icon: meta.icon,
        score: entry.score,
        text: entry.comment || "",
      });
    }
  }
  return items;
}

function computeAverageCriteria(itemsPerPart, metaList) {
  const averages = [];
  for (const meta of metaList) {
    const scores = itemsPerPart
      .map((list) => list.find((c) => c.key === meta.key)?.score)
      .filter((s) => typeof s === "number" && Number.isFinite(s));
    if (scores.length > 0) {
      const avg = roundHalf(scores.reduce((a, b) => a + b, 0) / scores.length);
      averages.push({
        key: meta.key,
        name: meta.label,
        short: meta.short,
        icon: meta.icon,
        score: avg,
      });
    }
  }
  return averages;
}

export function buildWritingReviewModel(data, writingSubmissions = []) {
  const tasksMeta = data?.test?.writingTasks || [];
  const tasks = writingSubmissions.map((s, idx) => {
    const info = tasksMeta.find((w) => w.idWritingTask === s.idWritingTask);
    const taskType = info?.taskType || (idx === 0 ? "TASK1" : "TASK2");
    const label = taskType === "TASK1" ? "Task 1" : taskType === "TASK2" ? "Task 2" : `Task ${idx + 1}`;
    const fb = s.aiDetailedFeedback;
    const criteria = extractCriteriaFromFeedback(fb, WRITING_CRITERIA_META);
    const text = s.submissionText || s.text || "";
    const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

    return {
      key: taskType.toLowerCase(),
      id: s.idWritingSubmission || `${taskType}-${idx}`,
      taskType,
      label,
      title: info?.title || label,
      instructions: info?.instructions || "",
      image: info?.image || null,
      submissionText: text,
      wordCount,
      band: typeof s.aiOverallScore === "number" ? s.aiOverallScore : null,
      status: s.aiGradingStatus || null,
      criteria,
      feedback: fb?.generalFeedback || "",
      corrections: mapDetailedCorrections(fb, "Writing"),
    };
  });

  const averageCriteria = computeAverageCriteria(
    tasks.map((t) => t.criteria),
    WRITING_CRITERIA_META,
  );
  const overallFeedback = tasks
    .map((t) => (t.feedback ? `${t.label}: ${t.feedback}` : ""))
    .filter(Boolean)
    .join("\n\n");

  return { tasks, averageCriteria, overallFeedback };
}

export function buildSpeakingReviewModel(data, speakingSubmissions = []) {
  const tasksMeta = data?.test?.speakingTasks || [];
  const parts = speakingSubmissions.map((s, idx) => {
    const info = tasksMeta.find((t) => t.idSpeakingTask === s.idSpeakingTask);
    const partCode = info?.part || `PART${idx + 1}`;
    const label =
      partCode === "PART1"
        ? "Part 1"
        : partCode === "PART2"
          ? "Part 2"
          : partCode === "PART3"
            ? "Part 3"
            : `Part ${idx + 1}`;
    const fb = s.aiDetailedFeedback;
    const criteria = extractCriteriaFromFeedback(fb, SPEAKING_CRITERIA_META);

    return {
      key: partCode.toLowerCase(),
      id: s.idSpeakingSubmission || `${partCode}-${idx}`,
      part: partCode,
      label,
      title: info?.title || label,
      audioUrl: s.audioUrl || null,
      transcript: s.transcript || "",
      band: typeof s.aiOverallScore === "number" ? s.aiOverallScore : null,
      status: s.aiGradingStatus || null,
      scoreBasis: fb?.scoreBasis || null,
      criteria,
      feedback: fb?.generalFeedback || "",
      corrections: mapDetailedCorrections(fb, "Speaking"),
    };
  });

  const averageCriteria = computeAverageCriteria(
    parts.map((p) => p.criteria),
    SPEAKING_CRITERIA_META,
  );
  const hasTranscriptEstimate = parts.some((p) => p.scoreBasis === "transcript_only");
  const overallFeedback = parts
    .map((p) => (p.feedback ? `${p.label}: ${p.feedback}` : ""))
    .filter(Boolean)
    .join("\n\n");

  return { parts, averageCriteria, hasTranscriptEstimate, overallFeedback };
}

function formatOptionLabel(options, idx) {
  const letter = String.fromCharCode(65 + Number(idx));
  const opt = Array.isArray(options) ? options[idx] : null;
  const text = typeof opt === "string" ? opt : opt?.text || "";
  return text ? `${letter}. ${text}` : letter;
}

export function formatCorrectAnswerFromMetadata(metadata = {}) {
  if (!metadata || typeof metadata !== "object") return "";
  const opts = Array.isArray(metadata.options) ? metadata.options : [];

  if (Array.isArray(metadata.correctOptionIndexes) && metadata.correctOptionIndexes.length > 0) {
    return metadata.correctOptionIndexes.map((idx) => formatOptionLabel(opts, idx)).join(", ");
  }
  if (typeof metadata.correctOptionIndex === "number") {
    return formatOptionLabel(opts, metadata.correctOptionIndex);
  }
  if (typeof metadata.correctAnswer === "string" && metadata.correctAnswer.trim()) {
    return metadata.correctAnswer.trim();
  }
  if (Array.isArray(metadata.correctAnswers) && metadata.correctAnswers.length > 0) {
    return metadata.correctAnswers.join(" / ");
  }
  if (Array.isArray(metadata.acceptedAnswers) && metadata.acceptedAnswers.length > 0) {
    return metadata.acceptedAnswers.join(" / ");
  }
  if (typeof metadata.correctLabel === "string" && metadata.correctLabel.trim()) {
    return metadata.correctLabel.trim();
  }
  if (typeof metadata.correctHeading === "string" && metadata.correctHeading.trim()) {
    return metadata.correctHeading.trim();
  }
  if (typeof metadata.correctHeadingIndex === "number") {
    return String(metadata.correctHeadingIndex + 1);
  }
  return "";
}

export function formatUserAnswer(answerRow, questionMetadata = {}) {
  if (!answerRow) return "";
  const opts = Array.isArray(questionMetadata?.options) ? questionMetadata.options : [];
  const payload = answerRow.answerPayload;

  if (payload && typeof payload === "object") {
    if (Array.isArray(payload.selectedIndexes) && payload.selectedIndexes.length > 0) {
      return payload.selectedIndexes.map((idx) => formatOptionLabel(opts, idx)).join(", ");
    }
    if (typeof payload.selectedIndex === "number") {
      return formatOptionLabel(opts, payload.selectedIndex);
    }
    if (typeof payload.text === "string" && payload.text.trim()) {
      return payload.text.trim();
    }
    if (typeof payload.value === "string" && payload.value.trim()) {
      return payload.value.trim();
    }
    if (typeof payload.selectedOption === "string" && payload.selectedOption.trim()) {
      return payload.selectedOption.trim();
    }
  }

  const rawText = answerRow.answerText ?? answerRow.userAnswer ?? answerRow.answer ?? "";
  return typeof rawText === "string" ? rawText.trim() : String(rawText || "");
}

function stripHtml(text) {
  if (!text) return "";
  return String(text).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

export function buildObjectiveReviewRows(data) {
  const userAnswers = data?.userAnswers || data?.userAnswer || data?.answers || [];
  const answerByQuestionId = new Map();
  for (const a of userAnswers) {
    const qid = a.idQuestion || a.questionId;
    if (qid) answerByQuestionId.set(qid, a);
  }

  const parts = data?.test?.parts;
  if (Array.isArray(parts) && parts.length > 0) {
    const rows = [];
    let seq = 0;
    for (let pIdx = 0; pIdx < parts.length; pIdx++) {
      const part = parts[pIdx];
      const partName = part.namePart || `Part ${pIdx + 1}`;
      for (const group of part.questionGroups || []) {
        for (const q of group.questions || []) {
          seq += 1;
          const ans = answerByQuestionId.get(q.idQuestion);
          const userAnswer = formatUserAnswer(ans, q.metadata);
          const correctAnswer =
            formatCorrectAnswerFromMetadata(q.metadata) ||
            (typeof ans?.correctAnswer === "string" ? ans.correctAnswer : "");
          const hasAnswer = Boolean(userAnswer);
          const isCorrect = Boolean(ans?.isCorrect);
          const status = !hasAnswer ? "unanswered" : isCorrect ? "correct" : "incorrect";

          rows.push({
            id: q.idQuestion || `q-${seq}`,
            questionNumber: q.questionNumber ?? seq,
            partName,
            questionType: q.questionType || group.questionType || "",
            questionTypeLabel:
              QUESTION_TYPE_LABELS_VI[q.questionType || group.questionType] ||
              q.questionType ||
              group.questionType ||
              "Câu hỏi",
            questionText: stripHtml(q.content) || `Câu hỏi số ${q.questionNumber ?? seq}`,
            userAnswer,
            correctAnswer,
            isCorrect,
            status,
          });
        }
      }
    }
    if (rows.length > 0) return rows;
  }

  // Fallback when test.parts is not present in response
  return userAnswers.map((a, idx) => {
    const userAnswer = formatUserAnswer(a);
    const correctAnswer = typeof a.correctAnswer === "string" ? a.correctAnswer : "";
    const status = !userAnswer ? "unanswered" : a.isCorrect ? "correct" : "incorrect";
    return {
      id: a.idQuestion || a.questionId || `ans-${idx}`,
      questionNumber: a.questionNumber ?? idx + 1,
      partName: a.partName || "",
      questionType: a.questionType || "",
      questionTypeLabel: QUESTION_TYPE_LABELS_VI[a.questionType] || a.questionType || "Câu hỏi",
      questionText: stripHtml(a.questionContent || a.content) || `Câu hỏi số ${a.questionNumber ?? idx + 1}`,
      userAnswer,
      correctAnswer,
      isCorrect: Boolean(a.isCorrect),
      status,
    };
  });
}
