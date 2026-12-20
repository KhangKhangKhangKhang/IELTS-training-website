import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Spin, message } from "antd";
import { ArrowLeft, BookOpen, Brain, FileText, ListChecks } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion"; // eslint-disable-line no-unused-vars
import { useAuth } from "@/context/authContext";
import { getPracticeTopicsAPI, getTopicSeedsAPI } from "@/services/apiTopic";
import { getClozePassagesAPI } from "@/services/apiCloze";
import { completeTaskAPI, getStudyPlanAPI } from "@/services/apiStudyPlanner";
import { getStudyDateKey } from "@/lib/studyPlannerState";
import ClozeTabContent from "@/components/cloze/ClozeTabContent";
import VocabTabContent from "./VocabTabContent";

const TABS = [
  { key: "flashcard", label: "Flashcard", icon: BookOpen, mode: "flashcard" },
  { key: "mcq", label: "Multiple Choice", icon: ListChecks, mode: "multiple" },
  { key: "fill", label: "Fill in blank", icon: FileText, mode: "fill" },
  { key: "cloze", label: "Cloze", icon: Brain, mode: "cloze" },
];

const TopicPractice = () => {
  const { idTopic } = useParams();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const plannerMarkedRef = useRef(false);

  const resolvePlannerTaskContext = useCallback(() => {
    const state = location.state;
    if (state?.plannerTaskType && (!state.idTopic || state.idTopic === idTopic)) {
      return {
        taskType: state.plannerTaskType,
        taskId: state.plannerTaskId || `topic-${idTopic}`,
      };
    }
    if (typeof sessionStorage !== "undefined") {
      try {
        const raw = sessionStorage.getItem("planner_active_topic_task");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (
            parsed?.plannerTaskType &&
            parsed?.idTopic === idTopic &&
            parsed?.dateKey === getStudyDateKey()
          ) {
            return {
              taskType: parsed.plannerTaskType,
              taskId: parsed.plannerTaskId || `topic-${idTopic}`,
            };
          }
        }
      } catch {
        // ignore invalid storage
      }
    }
    return null;
  }, [location.state, idTopic]);

  const markPlannerTopicTaskCompleted = useCallback(async () => {
    if (plannerMarkedRef.current || !user?.idUser || !idTopic) return;
    plannerMarkedRef.current = true;
    try {
      let ctx = resolvePlannerTaskContext();

      // Fallback: even if user opened /vocab-daily/topic/:idTopic directly, check if
      // today's Study Planner has a task pointing to this exact topic.
      if (!ctx) {
        const planRes = await getStudyPlanAPI(user.idUser).catch(() => null);
        const dailyTasks = planRes?.dailyTasks ?? planRes?.data?.dailyTasks ?? [];
        const matched = dailyTasks.find(
          (t) =>
            !t.completed &&
            (t.routeParams?.idTopic === idTopic ||
              t.route === `/vocab-daily/topic/${idTopic}`),
        );
        if (matched?.type) {
          ctx = { taskType: matched.type, taskId: matched.id || `topic-${idTopic}` };
        }
      }

      if (!ctx?.taskType) {
        plannerMarkedRef.current = false;
        return;
      }

      await completeTaskAPI(ctx.taskId, true, ctx.taskType);
      if (typeof sessionStorage !== "undefined") {
        try {
          sessionStorage.removeItem("planner_active_topic_task");
        } catch {
          // ignore
        }
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("test-submitted"));
      }
      message.success("🎉 Đã tự động đánh dấu hoàn thành nhiệm vụ lộ trình hôm nay!");
    } catch {
      plannerMarkedRef.current = false;
    }
  }, [user?.idUser, idTopic, resolvePlannerTaskContext]);

  const initialTab = (() => {
    const t = searchParams.get("tab");
    return TABS.some((tab) => tab.key === t) ? t : "flashcard";
  })();

  const [topic, setTopic] = useState(null);
  const [seeds, setSeeds] = useState([]);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [loadingTopic, setLoadingTopic] = useState(true);
  const [loadingSeeds, setLoadingSeeds] = useState(false);

  const [clozePassages, setClozePassages] = useState([]);
  const [clozeLoading, setClozeLoading] = useState(false);
  const [, setActivePassage] = useState(null);

  useEffect(() => {
    if (!user?.idUser) return;
    (async () => {
      setLoadingTopic(true);
      try {
        const res = await getPracticeTopicsAPI(user.idUser);
        const list = res?.data ?? [];
        const found = list.find((t) => t.idTopic === idTopic);
        if (!found) {
          message.error("Không tìm thấy chủ đề");
          navigate("/vocab-daily");
          return;
        }
        setTopic(found);
      } catch {
        message.error("Không thể tải chủ đề");
      } finally {
        setLoadingTopic(false);
      }
    })();
  }, [idTopic, user?.idUser, navigate]);

  useEffect(() => {
    if (!user?.idUser || !idTopic) return;
    (async () => {
      setLoadingSeeds(true);
      try {
        const res = await getTopicSeedsAPI(idTopic, user.idUser);
        setSeeds(res?.data ?? []);
      } catch {
        message.error("Không thể tải danh sách từ vựng");
      } finally {
        setLoadingSeeds(false);
      }
    })();
  }, [idTopic, user?.idUser]);

  // Lazy-load passages when the cloze tab opens.
  useEffect(() => {
    if (activeTab !== "cloze" || !idTopic) return;
    let cancelled = false;
    (async () => {
      setClozeLoading(true);
      try {
        const res = await getClozePassagesAPI({ idTopic });
        const list = (res?.data ?? res ?? []).filter((p) => p.isActive !== false);
        if (!cancelled) setClozePassages(Array.isArray(list) ? list : []);
      } catch {
        if (!cancelled) setClozePassages([]);
      } finally {
        if (!cancelled) setClozeLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTab, idTopic]);

  const activeMode = useMemo(
    () => TABS.find((t) => t.key === activeTab)?.mode ?? "flashcard",
    [activeTab],
  );

  // Word bank = the topic's vocab seeds, de-duplicated.
  const wordBank = useMemo(() => {
    const seen = new Set();
    const out = [];
    for (const s of seeds ?? []) {
        const w = (s.word ?? "").trim();
        if (w && !seen.has(w)) {
          seen.add(w);
          out.push(w);
        }
      }
    return out;
  }, [seeds]);

  if (loadingTopic) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  if (!topic) return null;

  return (
    <div className="min-h-screen bg-[#fafafc] dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        <header className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 bg-white rounded-xl hover:bg-gray-100"
            aria-label="Quay lại"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
              {topic.isDefault ? "Chủ đề mặc định" : "Chủ đề của tôi"}
            </span>
            <h1 className="font-heading mt-1 text-2xl font-black tracking-tight text-slate-800 dark:text-white">
              {topic.nameTopic}
            </h1>
            <div className="text-xs text-slate-500 mt-1">
              {topic.vocabSeedCount} từ vựng · {topic.clozePassageCount} cloze
            </div>
          </div>
        </header>

        {/* Tabs */}
        <div className="flex gap-1 bg-white dark:bg-slate-800 rounded-2xl p-1 w-fit shadow-sm">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveTab(tab.key);
                  if (tab.key !== "cloze") setActivePassage(null);
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-extrabold uppercase tracking-wide transition-all ${
                  isActive
                    ? "bg-[#6366f1] text-white shadow-[0_2px_0_#4338ca]"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        <section>
          <AnimatePresence mode="wait">
            {activeMode === "cloze" ? (
              <motion.div
                key="cloze-tab"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
              >
                <ClozeTabContent
                  passages={clozePassages}
                  loading={clozeLoading}
                  wordBank={wordBank}
                  onPassageCompleted={markPlannerTopicTaskCompleted}
                />
              </motion.div>
            ) : (
              <motion.div
                key={`vocab-${activeMode}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
              >
                <VocabTabContent
                  seeds={seeds}
                  mode={activeMode}
                  loading={loadingSeeds}
                  topicName={topic.nameTopic}
                  onSessionComplete={markPlannerTopicTaskCompleted}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
};

export default TopicPractice;