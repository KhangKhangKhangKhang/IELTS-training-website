import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Spin } from "antd";
import { useAuth } from "@/context/authContext";

import {
  getDetailInTestAPI,
  getTestResultByIdAPI,
  getExamProgressAPI,
  StartTestAPI,
} from "@/services/apiDoTest";
import { examAttemptPath } from "@/lib/examAttempt";
import {
  toMagicpathShape,
  buildAnswersMapForMagicpath,
} from "@/services/magicpathAdapter";
import ExamSecurityGate from "@/components/test/security/ExamSecurityGate";

// Code cũ — giữ cho teacher preview + review + Speaking fallback
const Listening = lazy(() => import("@/components/test/type/listening"));
const Reading = lazy(() => import("@/components/test/type/reading"));
const Writing = lazy(() => import("@/components/test/type/writing"));
const Speaking = lazy(() => import("@/components/test/type/speaking"));

// Magicpath screens
const IELTSListeningTestScreen = lazy(() =>
  import("@/components/magicpath/ielts-listening-test-screen/IELTSListeningTestScreen").then((m) => ({ default: m.IELTSListeningTestScreen }))
);
const IELTSReadingTestScreen = lazy(() =>
  import("@/components/magicpath/ielts-reading-test-screen/IELTSReadingTestScreen").then((m) => ({ default: m.IELTSReadingTestScreen }))
);
const IELTSWritingTestScreen = lazy(() =>
  import("@/components/magicpath/ielts-writing-test-screen/IELTSWritingTestScreen").then((m) => ({ default: m.IELTSWritingTestScreen }))
);
const IELTSSpeakingTestScreen = lazy(() =>
  import("@/components/magicpath/ielts-speaking-test-screen/IELTSSpeakingTestScreen").then((m) => ({ default: m.IELTSSpeakingTestScreen }))
);

const oldComponents = {
  LISTENING: Listening,
  READING: Reading,
  WRITING: Writing,
  SPEAKING: Speaking,
};

const MAGIC_PATH_TYPES = new Set(["LISTENING", "READING", "WRITING", "SPEAKING"]);

const DoTest = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const params = useParams();
  const { user } = useAuth();

  const searchParams = new URLSearchParams(location.search);
  const previewMode = searchParams.get("preview") === "teacher";
  const routeId = params.id || params.idTest;
  const state = location.state || {};
  const initialTestResult = state.initialTestResult;
  const explicitAttemptId = searchParams.get("attempt");
  const queryIdTest = searchParams.get("idTest");
  const attemptId = explicitAttemptId || initialTestResult?.idTestResult || initialTestResult?.id;
  const testHint = state.idTest || queryIdTest || routeId;
  const initialReview = !explicitAttemptId && Boolean(initialTestResult?.finishedAt);
  const viewerId = user?.idUser;
  const startingRef = useRef(null);
  const forceSubmitRef = useRef(null);
  const [examFinished, setExamFinished] = useState(false);
  const [loaded, setLoaded] = useState(null);
  const [error, setError] = useState(null);
  const loadKey = JSON.stringify([attemptId, testHint, viewerId, previewMode, initialReview]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!previewMode && !viewerId) return;

      if (!previewMode && !initialReview && !explicitAttemptId && attemptId) {
        navigate(examAttemptPath(attemptId), { replace: true });
        return;
      }

      if (!previewMode && !initialReview && !attemptId && testHint) {
        // Reuse the pending start request when Strict Mode replays the effect.
        if (startingRef.current?.key !== loadKey) {
          startingRef.current = { key: loadKey, request: StartTestAPI(viewerId, testHint, {}) };
        }
        const response = await startingRef.current.request;
        if (!cancelled) navigate(examAttemptPath(response.data.idTestResult), { replace: true });
        return;
      }

      const attempt = !previewMode && attemptId
        ? (await getTestResultByIdAPI(attemptId)).data
        : null;
      if (cancelled) return;
      if (!initialReview && attempt?.status === "FINISHED") {
        navigate(`/test/review/${attemptId}`, { replace: true });
        return;
      }
      if (attempt && attempt.status !== "IN_PROGRESS" && !initialReview) {
        setError(loadKey);
        return;
      }

      const idTest = attempt?.idTest || testHint;
      if (!idTest) {
        setError(loadKey);
        return;
      }
      const type = attempt?.test?.testType;
      const [testResponse, draftResponse] = await Promise.all([
        getDetailInTestAPI(idTest),
        !initialReview && (type === "READING" || type === "LISTENING")
          ? getExamProgressAPI(attemptId)
          : null,
      ]);
      if (cancelled) return;

      setLoaded({
        key: loadKey,
        idTest,
        attempt,
        test: testResponse.data,
        answers: draftResponse?.data?.userAnswer || [],
      });
    };
    load().catch((cause) => {
      if (!cancelled) {
        console.error("Unable to load exam attempt", cause);
        setError(loadKey);
      }
    });
    return () => { cancelled = true; };
  }, [attemptId, explicitAttemptId, initialReview, loadKey, navigate, previewMode, testHint, viewerId]);

  const attempt = loaded?.attempt;
  const test = loaded?.test;
  const idTest = loaded?.idTest;
  const resolvedType = (test?.testType || state.testType || "").toUpperCase();
  const useOld = previewMode || initialReview || !MAGIC_PATH_TYPES.has(resolvedType);
  const userAnswers = loaded?.answers;
  const writingTasks = test?.writingTasks;
  const testResultId = attempt?.idTestResult;

  const testDataMagicpath = useMemo(() => {
    if (useOld || !test) return null;
    // Speaking screen đọc testData.speakingTasks (BE shape) trực tiếp,
    // không cần qua toMagicpathShape (chỉ normalize Reading/Listening parts).
    if (resolvedType === "SPEAKING") {
      return test;
    }
    const answersMap = buildAnswersMapForMagicpath(userAnswers);
    return toMagicpathShape(test, answersMap);
  }, [useOld, test, userAnswers, resolvedType]);

  const initialAnswersForMagicpath = useMemo(() => {
    return buildAnswersMapForMagicpath(userAnswers);
  }, [userAnswers]);

  const handleSubmitSuccess = (result) => {
    setExamFinished(true);
    const id = result?.idTestResult || result?.id || testResultId;
    if (id) {
      navigate(`/test/review/${id}`, { replace: true });
    } else {
      navigate("/test");
    }
  };

  if (error === loadKey) {
    return (
      <div className="text-center py-12 text-gray-500">
        Không tải được dữ liệu đề thi.
        <button className="ml-2 underline" onClick={() => navigate("/test")}>Về trang Test</button>
      </div>
    );
  }

  if (loaded?.key !== loadKey) {
    return (
      <div className="text-center py-12">
        <Spin size="large" />
      </div>
    );
  }

  // Code cũ (teacher preview, review mode)
  if (useOld) {
    const OldComp = oldComponents[resolvedType];
    if (!OldComp) {
      return (
        <div className="text-center py-12 text-gray-500">
          Không tìm thấy loại đề: {resolvedType}
        </div>
      );
    }
    return (
      <OldComp
        idTest={idTest}
        duration={state.duration || test?.duration}
        initialTestResult={initialTestResult}
        previewMode={previewMode}
      />
    );
  }

  // Magicpath
  if (!testDataMagicpath) {
    return (
      <div className="text-center py-12">
        <Spin size="large" />
      </div>
    );
  }

  const commonProps = {
    testData: testDataMagicpath,
    testResultId: testResultId || undefined,
    startedAt: attempt?.startedAt,
    userId: user?.idUser,
    onSubmitSuccess: handleSubmitSuccess,
    forceSubmitRef,
  };

  let screen = null;
  if (resolvedType === "LISTENING") {
    screen = (
      <IELTSListeningTestScreen key={testResultId} {...commonProps} initialAnswers={initialAnswersForMagicpath} />
    );
  } else if (resolvedType === "READING") {
    screen = (
      <IELTSReadingTestScreen key={testResultId} {...commonProps} initialAnswers={initialAnswersForMagicpath} />
    );
  } else if (resolvedType === "WRITING") {
    screen = (
      <IELTSWritingTestScreen
        key={testResultId}
        {...commonProps}
        writingTasks={writingTasks}
        initialAnswers={initialAnswersForMagicpath}
      />
    );
  } else if (resolvedType === "SPEAKING") {
    screen = <IELTSSpeakingTestScreen key={testResultId} {...commonProps} />;
  }

  if (screen) {
    return (
      <ExamSecurityGate
        skill={resolvedType}
        enabled={!previewMode && !initialReview}
        isSubmitted={examFinished}
        onForceSubmit={() => {
          forceSubmitRef.current?.();
        }}
      >
        <Suspense fallback={<div className="text-center py-12"><Spin size="large" /></div>}>
          {screen}
        </Suspense>
      </ExamSecurityGate>
    );
  }
  return (
    <div className="text-center py-12 text-gray-500">
      Không tìm thấy loại đề: {resolvedType}
    </div>
  );
};

export default DoTest;
