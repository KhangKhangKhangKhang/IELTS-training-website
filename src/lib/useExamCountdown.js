import { useEffect, useState } from "react";
import { remainingExamSeconds } from "./examAttempt";

export function useExamCountdown(startedAt, totalSeconds) {
  const [fallbackStart] = useState(() => new Date().toISOString());
  const start = startedAt || fallbackStart;
  const [secondsLeft, setSecondsLeft] = useState(() => remainingExamSeconds(start, totalSeconds));

  useEffect(() => {
    const tick = () => setSecondsLeft(remainingExamSeconds(start, totalSeconds));
    tick();
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [start, totalSeconds]);

  return secondsLeft;
}
