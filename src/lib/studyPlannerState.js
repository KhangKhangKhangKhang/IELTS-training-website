export const STUDY_ASSESSMENT_ROUTE = "/test";

export const needsStudyPlan = (plan) =>
  plan?.currentBand != null && (plan.targetBand == null || plan.daysUntilExam == null);

export const isStudyTaskCompleted = (task, completionMap) =>
  completionMap?.[task.type]?.completed ?? task.completed === true;

export const getStudyDateKey = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(date);
