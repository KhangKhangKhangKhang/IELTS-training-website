import { useLocation, useParams, useNavigate } from "react-router";
import { useCallback, useEffect, useRef } from "react";
import { message } from "antd";
import { IELTSTestResultReview } from "@/components/magicpath/ielts-test-result-review/IELTSTestResultReview";
import { useAuth } from "@/context/authContext";
import { examAttemptPath } from "@/lib/examAttempt";
import { getStudyDateKey } from "@/lib/studyPlannerState";
import { completeTaskAPI, getStudyPlanAPI } from "@/services/apiStudyPlanner";
import { getTestResultByIdAPI, StartTestAPI } from "@/services/apiDoTest";

const TestResultReview = () => {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const retaking = useRef(false);
  const plannerMarkedRef = useRef(false);

  const resolvePlannerReviewContext = useCallback(() => {
    const state = location.state;
    if (state?.plannerTaskType && (!state.idTestResult || state.idTestResult === id)) {
      return {
        taskType: state.plannerTaskType,
        taskId: state.plannerTaskId || `review-${id}`,
        fromPlanner: Boolean(state.fromPlanner),
      };
    }
    if (typeof sessionStorage !== "undefined") {
      try {
        const raw = sessionStorage.getItem("planner_active_review_task");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (
            parsed?.plannerTaskType &&
            parsed?.idTestResult === id &&
            parsed?.dateKey === getStudyDateKey()
          ) {
            return {
              taskType: parsed.plannerTaskType,
              taskId: parsed.plannerTaskId || `review-${id}`,
              fromPlanner: Boolean(parsed.fromPlanner),
            };
          }
        }
      } catch {
        // ignore invalid storage
      }
    }
    return null;
  }, [location.state, id]);

  const markReviewTaskCompleted = useCallback(async () => {
    if (plannerMarkedRef.current || !user?.idUser || !id) return;
    plannerMarkedRef.current = true;
    try {
      let ctx = resolvePlannerReviewContext();
      if (!ctx) {
        const planRes = await getStudyPlanAPI(user.idUser).catch(() => null);
        const dailyTasks = planRes?.dailyTasks ?? planRes?.data?.dailyTasks ?? [];
        const matched = dailyTasks.find(
          (t) =>
            !t.completed &&
            (t.routeParams?.idTestResult === id || t.route === `/test/review/${id}`),
        );
        if (matched?.type) {
          ctx = { taskType: matched.type, taskId: matched.id || `review-${id}`, fromPlanner: true };
        }
      }

      if (!ctx?.taskType) {
        plannerMarkedRef.current = false;
        return;
      }

      await completeTaskAPI(ctx.taskId, true, ctx.taskType);
      if (typeof sessionStorage !== "undefined") {
        try {
          sessionStorage.removeItem("planner_active_review_task");
        } catch {
          // ignore
        }
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("test-submitted"));
      }
      message.success("🎉 Đã tự động đánh dấu hoàn thành nhiệm vụ xem lại lỗi sai hôm nay!");
    } catch {
      plannerMarkedRef.current = false;
    }
  }, [user?.idUser, id, resolvePlannerReviewContext]);

  // Auto-mark complete once the learner spends 5s actively reviewing their mistakes
  useEffect(() => {
    if (!user?.idUser || !id) return undefined;
    const timer = setTimeout(() => {
      markReviewTaskCompleted();
    }, 5000);
    return () => clearTimeout(timer);
  }, [user?.idUser, id, markReviewTaskCompleted]);

  const handleBack = async () => {
    const ctx = resolvePlannerReviewContext();
    await markReviewTaskCompleted();
    navigate(ctx?.fromPlanner ? "/study-planner" : "/test");
  };

  const handleRetake = async () => {
    if (retaking.current || !user?.idUser) return;
    retaking.current = true;
    try {
      const { data: previous } = await getTestResultByIdAPI(id);
      const { data: fresh } = await StartTestAPI(user.idUser, previous.idTest, {});
      navigate(examAttemptPath(fresh.idTestResult));
    } catch (error) {
      console.error("Unable to start a new exam attempt", error);
      message.error("Không thể bắt đầu lại bài thi. Vui lòng thử lại.");
    } finally {
      retaking.current = false;
    }
  };

  return (
    <IELTSTestResultReview
      testResultId={id}
      user={user}
      onBack={handleBack}
      onRetake={handleRetake}
    />
  );
};

export default TestResultReview;
