export const examAttemptPath = (idTestResult) =>
  `/doTest?attempt=${encodeURIComponent(idTestResult)}`;

export function examDurationSeconds(testData, fallbackMinutes) {
  const rawDuration = Number(testData?.duration);
  if (rawDuration > 0) {
    // Older exam records entered the duration in minutes.
    return rawDuration > 200 ? rawDuration : rawDuration * 60;
  }
  return (Number(testData?.durationMinutes) || fallbackMinutes) * 60;
}

export function examDurationMinutes(testData, fallbackMinutes = 0) {
  const rawDuration = Number(testData?.duration);
  if (rawDuration > 0) {
    return rawDuration > 200 ? Math.round(rawDuration / 60) : rawDuration;
  }
  const explicitMinutes = Number(testData?.durationMinutes);
  if (explicitMinutes > 0) return explicitMinutes;
  return fallbackMinutes > 0 ? fallbackMinutes : null;
}

export function remainingExamSeconds(startedAt, totalSeconds, now = Date.now()) {
  const started = Date.parse(startedAt);
  if (!Number.isFinite(started)) return totalSeconds;
  return Math.min(totalSeconds, Math.max(0, Math.ceil((started + totalSeconds * 1000 - now) / 1000)));
}

export function toggleExamChoice(selected, index, selectionCount) {
  if (selected.includes(index)) return selected.filter((value) => value !== index);
  if (selectionCount === 1) return [index];
  return selected.length < selectionCount ? [...selected, index] : selected;
}
