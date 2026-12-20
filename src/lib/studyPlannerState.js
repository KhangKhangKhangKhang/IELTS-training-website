export const STUDY_ASSESSMENT_ROUTE = "/test";

const TASK_BASE_ROUTE_BY_TYPE = {
  GRAMMAR: "/grammar-practice",
  VOCABULARY: "/vocab-daily",
  READING: "/test",
  LISTENING: "/test",
  WRITING: "/test",
  SPEAKING: "/test",
};

export const needsStudyPlan = (plan) =>
  plan?.currentBand != null && (plan.targetBand == null || plan.daysUntilExam == null);

export const isStudyTaskCompleted = (task, completionMap) =>
  completionMap?.[task.type]?.completed ?? task.completed === true;

export const getStudyTaskStatus = (task, completionMap) => {
  const entry = completionMap?.[task?.type];
  const completed = entry?.completed ?? task?.completed === true;
  const attempted = Boolean(entry?.attempted);
  const accuracy = typeof entry?.accuracy === "number" ? entry.accuracy : null;
  const needsImprovement = !completed && Boolean(entry?.needsImprovement || attempted);
  return {
    completed,
    attempted,
    accuracy,
    needsImprovement,
  };
};

export const getStudyDateKey = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(date);

const DIRECT_ROUTE_PREFIXES = [
  "/test/review/",
  "/vocab-daily/topic/",
  "/grammar/",
];

export const buildStudyTaskRoute = (task) => {
  if (!task) return null;
  const rawRoute = typeof task.route === "string" ? task.route.trim() : "";
  if (
    rawRoute &&
    DIRECT_ROUTE_PREFIXES.some((prefix) => rawRoute.startsWith(prefix))
  ) {
    return rawRoute;
  }

  const type = String(task.type || "").toUpperCase();
  const base =
    TASK_BASE_ROUTE_BY_TYPE[type] ||
    (rawRoute && rawRoute !== "/doTest" ? rawRoute : null);
  if (!base) return null;

  if (base === "/test") {
    const params = new URLSearchParams();
    const skill = task.routeParams?.skill || type.toLowerCase();
    if (skill && ["reading", "listening", "writing", "speaking"].includes(skill)) {
      params.set("skill", skill);
    }
    if (task.routeParams?.questionType) {
      params.set("questionType", String(task.routeParams.questionType));
    }
    const focusPart = task.routeParams?.focusPart ?? task.routeParams?.part;
    if (focusPart != null) {
      params.set("focusPart", String(focusPart));
    }
    if (task.routeParams?.recommendedTestId) {
      params.set("highlightTest", String(task.routeParams.recommendedTestId));
    }
    const qs = params.toString();
    return qs ? `/test?${qs}` : "/test";
  }

  return base;
};
