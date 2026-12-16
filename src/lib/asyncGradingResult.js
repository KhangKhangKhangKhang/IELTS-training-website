export function getAsyncGradingState(payload) {
  const result = payload?.result || payload;
  const skill = (payload?.test?.testType || result?.testType || result?.skill || "").toUpperCase();
  const isWriting = skill === "WRITING";
  if (!isWriting && skill !== "SPEAKING") return "ready";

  const submissions = isWriting
    ? payload.writingSubmissions || payload.writingSubmission
    : payload.speakingSubmissions || payload.speakingSubmission;
  const items = (submissions || []).filter(Boolean);
  if (!items.length) return "ready";
  if (items.some(({ aiGradingStatus }) => aiGradingStatus === "PENDING" || aiGradingStatus === "GRADING")) {
    return "pending";
  }
  if (items.every(({ aiGradingStatus }) => aiGradingStatus === "FAILED")) return "failed";

  // Match the worker's aggregate when deciding if a terminal 0 is still pending.
  const score = (item) => item.aiGradingStatus === "COMPLETED" ? Number(item.aiOverallScore) || 0 : 0;
  let expectedBand;
  if (isWriting) {
    const taskTypes = new Map((payload.test?.writingTasks || []).map((task) =>
      [task.idWritingTask, task.taskType?.toUpperCase()],
    ));
    const scores = new Map(items.map((item) =>
      [taskTypes.get(item.idWritingTask) || item.writingTask?.taskType?.toUpperCase(), score(item)],
    ));
    expectedBand = scores.has(undefined)
      ? undefined
      : Math.round(((scores.get("TASK1") || 0) + 2 * (scores.get("TASK2") || 0)) / 3 * 2) / 2;
  } else {
    expectedBand = Math.round(items.reduce((total, item) => total + score(item), 0) / items.length * 2) / 2;
  }

  const band = Number(result.band_score ?? result.bandScore ?? payload.bandScore ?? 0);
  if (expectedBand == null) {
    return band === 0 && items.some((item) => score(item) > 0) ? "pending" : "ready";
  }
  return band === expectedBand ? "ready" : "pending";
}
