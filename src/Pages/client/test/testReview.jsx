import React, { useState, useEffect, useMemo } from "react";
import { Modal, message, Spin } from "antd";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/authContext";
import { getAPITest } from "@/services/apiTest";
import { examAttemptPath } from "@/lib/examAttempt";
import { StartTestAPI, getBestBandByTestAPI } from "@/services/apiDoTest";
import {
  IELTSTestDiscoveryScreen,
} from "@/components/magicpath/ielts-test-discovery-screen/IELTSTestDiscoveryScreen";
import TestHistoryPanel from "@/components/test/TestHistoryPanel";
import {
  mapTestTypeToSkill,
  mapLevelToDiff,
  formatDuration,
  computeRecentIds,
  getSkillCounts,
  getCachedUserStats,
  setCachedUserStats,
} from "@/components/test/testDiscoveryUtils";

const VALID_SKILLS = new Set(["all", "reading", "listening", "writing", "speaking"]);

const TestPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();

  const initialTabParam = searchParams.get("tab") === "history" ? "history" : "catalog";
  const initialSkillParam = (searchParams.get("skill") || "all").toLowerCase();
  const initialFocusPartParam = searchParams.get("focusPart") || searchParams.get("part") || "";
  const initialQuestionTypeParam = (searchParams.get("questionType") || "all").toUpperCase();
  const initialHighlightTestParam = searchParams.get("highlightTest") || "";

  const [activePageTab, setActivePageTab] = useState(initialTabParam);
  const [historyCount, setHistoryCount] = useState(null);

  // UI filter state (initialized from URL query params so StudyPlanner links land directly on matching tests)
  const [skill, setSkillState] = useState(
    VALID_SKILLS.has(initialSkillParam) ? initialSkillParam : "all"
  );
  const [diff, setDiff] = useState("all");
  const [focusPart, setFocusPart] = useState(
    ["1", "2", "3", "4"].includes(initialFocusPartParam) ? initialFocusPartParam : ""
  );
  const [questionType, setQuestionType] = useState(
    initialQuestionTypeParam && initialQuestionTypeParam !== "ALL"
      ? initialQuestionTypeParam
      : "all"
  );
  const [highlightedTestId, setHighlightedTestId] = useState(initialHighlightTestParam);
  const [search, setSearch] = useState("");
  const [view, setView] = useState("grid");

  // Keep query params synchronized cleanly when user switches skill/questionType
  const setSkill = (nextSkill) => {
    setSkillState(nextSkill);
    // Reset incompatible sub-filters when switching skill
    setFocusPart("");
    setQuestionType("all");
    setHighlightedTestId("");
  };

  useEffect(() => {
    const next = new URLSearchParams();
    if (activePageTab === "history") {
      next.set("tab", "history");
    } else {
      if (skill !== "all") next.set("skill", skill);
      if (questionType !== "all") next.set("questionType", questionType);
      if (focusPart) next.set("focusPart", focusPart);
      if (highlightedTestId) next.set("highlightTest", highlightedTestId);
    }
    const nextStr = next.toString();
    const curStr = searchParams.toString();
    if (nextStr !== curStr) {
      setSearchParams(next, { replace: true });
    }
  }, [activePageTab, skill, focusPart, questionType, highlightedTestId, searchParams, setSearchParams]);

  // Data state
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [userStatsById, setUserStatsById] = useState({});
  const [statsLoading, setStatsLoading] = useState(false);

  // Confirm flow (preserved exactly from the previous page)
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [selectedExam, setSelectedExam] = useState(null);
  const [startingTest, setStartingTest] = useState(false);

  // Effect A: blocking — fetch the test list. Page renders as soon as this
  // resolves (server-cached 1h on the backend, so typically <100ms after
  // the first hit).
  useEffect(() => {
    let cancelled = false;
    const fetchExams = async () => {
      setLoading(true);
      try {
        const res = await getAPITest({ limit: 100 });
        if (!cancelled) setExams(res?.data || []);
      } catch (error) {
        console.error("Lỗi tải dữ liệu:", error);
        if (!cancelled) message.error("Không tải được danh sách đề thi.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchExams();
    return () => {
      cancelled = true;
    };
  }, []);

  // Effect B: non-blocking — fetch the per-user best-band stats. Fired
  // in parallel with Effect A (mount → both run). Cards that depend on
  // userStatsById show a neutral state until this resolves.
  useEffect(() => {
    if (!user?.idUser) {
      setUserStatsById({});
      return;
    }
    const cached = getCachedUserStats(user.idUser);
    if (cached) {
      setUserStatsById(cached);
      return;
    }
    let cancelled = false;
    setStatsLoading(true);
    (async () => {
      try {
        const res = await getBestBandByTestAPI(user.idUser);
        const data = res?.data || {};
        if (!cancelled) {
          setUserStatsById(data);
          setCachedUserStats(user.idUser, data);
        }
      } catch (error) {
        console.error("Lỗi tải user stats:", error);
        if (!cancelled) setUserStatsById({});
      } finally {
        if (!cancelled) setStatsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.idUser]);

  // Map raw exam objects → DiscoveryTestItem shape the design component
  // expects. Memoized so the filter bar / typing in the search box
  // doesn't re-map the entire list on every keystroke.
  const playableExams = useMemo(() => {
    return (exams || []).filter((e) => {
      if (!Array.isArray(e.partSummary)) return true;
      const total = e.partSummary.reduce((sum, p) => sum + (p?.totalQuestions || 0), 0);
      return total > 0;
    });
  }, [exams]);

  const recentIds = useMemo(
    () => computeRecentIds(playableExams, 5),
    [playableExams]
  );

  const discoveryTests = useMemo(() => {
    return playableExams.map((e) => {
      const stats = userStatsById[e.idTest];
      const dur = formatDuration(e.duration);
      return {
        id: e.idTest,
        title: e.title,
        img: e.img || null,
        skill: mapTestTypeToSkill(e.testType),
        difficulty: mapLevelToDiff(e.level),
        duration: dur.label.replace(" phút", ""), // numeric minutes for the card
        questions: e.numberQuestion || 0,
        attempts: e.attempts || 0,
        avgBand: e.avgBand ?? null,
        bestBand: stats ? Number(stats.maxBand) || null : null,
        lastFinishedAt: stats?.lastFinishedAt
          ? new Date(stats.lastFinishedAt).toISOString()
          : null,
        isNew: recentIds.has(e.idTest || e.id),
        questionTypes: Array.isArray(e.questionTypes) ? e.questionTypes : [],
        questionTypeCounts: e.questionTypeCounts || {},
        partSummary: Array.isArray(e.partSummary) ? e.partSummary : [],
      };
    });
  }, [playableExams, userStatsById, recentIds]);

  const counts = useMemo(() => getSkillCounts(playableExams), [playableExams]);

  // === Confirm flow (unchanged from previous page) =====================
  const handleStartClick = (test) => {
    if (!user) {
      navigate("/login");
      return;
    }
    // The design component passes a DiscoveryTestItem; map back to the
    // shape the existing confirm modal uses (it expects the raw API test
    // fields).
    const raw = exams.find((e) => e.idTest === test.id);
    if (!raw) {
      message.error("Không tìm thấy thông tin đề thi.");
      return;
    }
    setSelectedExam(raw);
    setConfirmModalOpen(true);
  };

  const handleConfirmStart = async () => {
    if (!user?.idUser || !selectedExam) return;
    setStartingTest(true);
    try {
      const res = await StartTestAPI(user.idUser, selectedExam.idTest, {});
      const testResultData = res?.data?.data ?? res?.data;
      if (testResultData?.idTestResult) {
        message.success("Bắt đầu làm bài!");
        setConfirmModalOpen(false);
        navigate(examAttemptPath(testResultData.idTestResult));
      } else {
        throw new Error("Không lấy được ID bài làm (idTestResult)");
      }
    } catch (err) {
      console.error(err);
      message.error("Không thể bắt đầu bài thi. Vui lòng thử lại.");
    } finally {
      setStartingTest(false);
    }
  };

  // === Render =========================================================
  return (
    <div className="relative min-h-screen bg-[#fafafc]">
      {/* Top-level 2-Tab Bar: Kho đề thi | Lịch sử làm bài */}
      <div className="max-w-7xl mx-auto px-6 pt-5">
        <div className="inline-flex items-center gap-1.5 bg-white p-1.5 rounded-2xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed]">
          <button
            type="button"
            onClick={() => setActivePageTab("catalog")}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold transition-all flex items-center gap-2 ${
              activePageTab === "catalog"
                ? "bg-[#6366f1] text-white shadow-[0_3px_0_#4338ca]"
                : "text-[#64748b] hover:text-[#1e1b4b] hover:bg-[#f8fafc]"
            }`}
          >
            <span>📚 Kho đề thi</span>
            {exams.length > 0 && (
              <span
                className={`px-2 py-0.5 rounded-lg text-[11px] font-black ${
                  activePageTab === "catalog"
                    ? "bg-white/20 text-white"
                    : "bg-[#f1f5f9] text-[#475569]"
                }`}
              >
                {exams.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActivePageTab("history")}
            className={`px-4 py-2 rounded-xl text-sm font-extrabold transition-all flex items-center gap-2 ${
              activePageTab === "history"
                ? "bg-[#6366f1] text-white shadow-[0_3px_0_#4338ca]"
                : "text-[#64748b] hover:text-[#1e1b4b] hover:bg-[#f8fafc]"
            }`}
          >
            <span>📜 Lịch sử làm bài</span>
            {historyCount != null && (
              <span
                className={`px-2 py-0.5 rounded-lg text-[11px] font-black ${
                  activePageTab === "history"
                    ? "bg-white/20 text-white"
                    : "bg-[#f1f5f9] text-[#475569]"
                }`}
              >
                {historyCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {activePageTab === "history" ? (
        <main className="max-w-7xl mx-auto px-6 py-5">
          <TestHistoryPanel
            onExploreTests={() => setActivePageTab("catalog")}
            onCountChange={setHistoryCount}
          />
        </main>
      ) : loading && exams.length === 0 ? (
        <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 bg-[#fafafc]">
          <Spin size="large" />
          <span className="text-sm font-semibold text-[#64748b]">Đang tải đề thi...</span>
        </div>
      ) : (
        <IELTSTestDiscoveryScreen
          tests={discoveryTests}
          counts={counts}
          userStatsById={userStatsById}
          statsLoading={statsLoading}
          skill={skill}
          setSkill={setSkill}
          diff={diff}
          setDiff={setDiff}
          focusPart={focusPart}
          onClearFocusPart={() => setFocusPart("")}
          highlightedTestId={highlightedTestId}
          questionType={questionType}
          setQuestionType={setQuestionType}
          search={search}
          setSearch={setSearch}
          view={view}
          setView={setView}
          onStartTest={handleStartClick}
        />
      )}

      <Modal
        title="Xác nhận làm bài"
        open={confirmModalOpen}
        onOk={handleConfirmStart}
        onCancel={() => setConfirmModalOpen(false)}
        confirmLoading={startingTest}
        okText="Bắt đầu ngay"
        cancelText="Hủy"
      >
        <p>
          Bạn có chắc chắn muốn bắt đầu làm đề thi:{" "}
          <strong>{selectedExam?.title}</strong>?
        </p>
        <p className="text-gray-500 text-sm mt-2">
          Thời gian làm bài sẽ được tính ngay khi bạn nhấn Bắt đầu.
        </p>
      </Modal>
    </div>
  );
};

export default TestPage;
