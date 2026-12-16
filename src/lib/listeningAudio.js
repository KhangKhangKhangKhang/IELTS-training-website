export function resolveListeningAudioUrl(testData, currentSection) {
  const sectionUrl = typeof currentSection?.audioUrl === 'string'
    ? currentSection.audioUrl.trim()
    : '';
  if (sectionUrl) {
    return { url: sectionUrl, scope: 'section' };
  }

  const testUrl = [
    testData?.audioUrl,
    testData?.listeningAudio,
    testData?.audio,
  ].find((value) => typeof value === 'string' && value.trim().length > 0);

  if (testUrl) {
    return { url: testUrl.trim(), scope: 'test' };
  }

  return { url: '', scope: 'none' };
}

export function findListeningSectionForQuestion(sections, displayNum) {
  if (!Array.isArray(sections) || sections.length === 0) return null;
  const num = Number(displayNum);
  if (!Number.isFinite(num)) return sections[0];
  return (
    sections.find(
      (section) =>
        Array.isArray(section?.questionRange) &&
        num >= section.questionRange[0] &&
        num <= section.questionRange[1],
    ) || sections[0]
  );
}

export function computeAudioProgress(currentTime, duration) {
  const safeCurrent = Number(currentTime);
  const safeDuration = Number(duration);
  if (!Number.isFinite(safeCurrent) || !Number.isFinite(safeDuration) || safeDuration <= 0) {
    return 0;
  }
  return Math.min(100, Math.max(0, (safeCurrent / safeDuration) * 100));
}

export function clampAudioTime(targetTime, duration) {
  const safeTarget = Number(targetTime);
  const safeDuration = Number(duration);
  if (!Number.isFinite(safeTarget) || safeTarget <= 0) return 0;
  if (!Number.isFinite(safeDuration) || safeDuration <= 0) return safeTarget;
  return Math.min(safeDuration, safeTarget);
}
