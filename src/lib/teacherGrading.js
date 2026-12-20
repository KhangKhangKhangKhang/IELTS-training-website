const LEXICAL_RESOURCE = ["lexicalResource", "Lexical Resource"];
const GRAMMATICAL_RANGE = ["grammaticalRangeAndAccuracy", "Grammatical Range & Accuracy"];
const GENERAL_FEEDBACK = ["generalFeedback", "General feedback"];

export const TEACHER_RUBRICS = {
  WRITING: [
    ["taskResponse", "Task Response"],
    ["coherenceAndCohesion", "Coherence & Cohesion"],
    LEXICAL_RESOURCE,
    GRAMMATICAL_RANGE,
    GENERAL_FEEDBACK,
  ],
  SPEAKING: [
    ["fluencyAndCoherence", "Fluency & Coherence"],
    LEXICAL_RESOURCE,
    GRAMMATICAL_RANGE,
    ["pronunciation", "Pronunciation"],
    GENERAL_FEEDBACK,
  ],
};

export function buildTeacherScore(type, band, comments) {
  const rubric = TEACHER_RUBRICS[type];
  if (!rubric || band == null || String(band).trim() === "") return null;
  const bandScore = Number(band);
  if (bandScore < 0 || bandScore > 9 || !Number.isInteger(bandScore * 2)) return null;

  const feedback = {};
  for (const [key] of rubric) {
    const comment = comments[key]?.trim();
    if (comment) feedback[key] = comment;
  }
  return Object.keys(feedback).length ? { bandScore, feedback } : null;
}
