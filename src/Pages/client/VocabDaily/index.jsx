import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Spin, message } from "antd";
import { useAuth } from "@/context/authContext";
import { getDailySessionAPI, completeDailyVocabAPI } from "@/services/apiVocab";
import { getPracticeTopicsAPI } from "@/services/apiTopic";
import { ArrowLeft, Check, X, RotateCcw, BookOpen, Star, Clock } from "lucide-react";
import SaveWordModal from "@/components/Vocab/SaveWordModal";
import VocabImage from "@/components/Vocab/VocabImage";
import FillInPractice from "@/components/Vocab/FillInPractice";
import MultipleChoicePractice from "@/components/Vocab/MultipleChoicePractice";
import AppModal from "@/components/shared/AppModal";

const QUOTA_OPTIONS = [5, 10, 15, 20];

const VocabDaily = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const clozeIntent = searchParams.get("intent") === "cloze";
  const { user } = useAuth();
  const [vocabList, setVocabList] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCompleted, setIsCompleted] = useState(false);
  const [summary, setSummary] = useState(null);
  const [rewardedXp, setRewardedXp] = useState(0);
  const [showRetryModal, setShowRetryModal] = useState(false);

  const [quota, setQuota] = useState(15);
  const [showQuotaSelector, setShowQuotaSelector] = useState(true);
  const [practiceMode, setPracticeMode] = useState("flashcard");

  const [dueCount, setDueCount] = useState(0);
  const [newCount, setNewCount] = useState(0);

  const [showSaveModal, setShowSaveModal] = useState(false);
  const [wordToSave, setWordToSave] = useState(null);

  // Topic picker state (for cho-cloze topic picker)
  const [topics, setTopics] = useState([]);
  const [loadingTopics, setLoadingTopics] = useState(false);

  useEffect(() => {
    if (!user?.idUser) return;
    (async () => {
      setLoadingTopics(true);
      try {
        const res = await getPracticeTopicsAPI(user.idUser);
        setTopics(res?.data ?? res ?? []);
      } catch {
        message.error("Không thể tải danh sách chủ đề");
      } finally {
        setLoadingTopics(false);
      }
    })();
  }, [user?.idUser]);

  const handleTopicPick = (idTopic) => {
    const suffix = clozeIntent ? "?tab=cloze" : "";
    navigate(`/vocab-daily/topic/${idTopic}${suffix}`);
  };

  const clozeTopics = topics.filter((t) => (t.clozePassageCount ?? 0) > 0);

  useEffect(() => {
    // Auto-load when user changes (but start with quota selector)
  }, [user?.idUser]);

  const loadDailyVocab = async () => {
    if (!user?.idUser) return;

    try {
      setLoading(true);
      setError(null);
      const data = await getDailySessionAPI(user.idUser, quota);
      setVocabList(data.words || []);
      setDueCount(data.dueCount || 0);
      setNewCount(data.newCount || 0);
      setCurrentIndex(0);
      setIsFlipped(false);
      setAnswers({});
      setIsCompleted(false);
      setSummary(null);
      setRewardedXp(0);
      setShowRetryModal(false);
      setShowQuotaSelector(false);
    } catch (err) {
      console.error("Error loading daily vocab:", err);
      setError("Không thể tải danh sách từ vựng. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const handleFlip = () => setIsFlipped(!isFlipped);

  const handleAnswer = async (isCorrect) => {
    const currentVocab = vocabList[currentIndex];
    if (!currentVocab) return;

    const quality = isCorrect ? 5 : 1;
    const nextAnswers = {
      ...answers,
      [currentVocab.idVocab]: { isCorrect, quality },
    };

    setAnswers(nextAnswers);

    if (currentIndex < vocabList.length - 1) {
      setCurrentIndex(prev => prev + 1);
      setIsFlipped(false);
    } else {
      await submitResults(nextAnswers);
    }
  };

  const applyCompletionResult = (payload, fallbackCorrect = 0, fallbackTotal = 0) => {
    const rawSummary = payload?.summary || payload || {};
    const total = Number(rawSummary.total ?? fallbackTotal ?? 0);
    const correct = Number(rawSummary.correct ?? fallbackCorrect ?? 0);
    const incorrect = Number(rawSummary.incorrect ?? Math.max(0, total - correct));
    const accuracy =
      typeof rawSummary.accuracy === "number"
        ? rawSummary.accuracy
        : total > 0
          ? Math.round((correct / total) * 100)
          : 0;
    const minAccuracy = Number(rawSummary.minAccuracy ?? 60);
    const minWords = Number(rawSummary.minWords ?? 5);
    const passed =
      typeof rawSummary.passed === "boolean"
        ? rawSummary.passed
        : total >= minWords && accuracy >= minAccuracy;

    setSummary({ total, correct, incorrect, accuracy, passed, minAccuracy, minWords });
    setRewardedXp(Number(payload?.rewardedXp ?? 0));
    setIsCompleted(true);
    setShowRetryModal(!passed);

    // Notify Study Planner / HomePage / Navbar widgets immediately
    window.dispatchEvent(new Event("test-submitted"));
    if (passed) {
      window.dispatchEvent(new Event("streak-update"));
      window.dispatchEvent(new Event("xp-update"));
    }
  };

  const submitResults = async (finalAnswers = answers) => {
    if (!user?.idUser) return;

    const answerList = Object.entries(finalAnswers).map(([vocabId, data]) => ({
      vocabId,
      isCorrect: data.isCorrect,
    }));

    try {
      const result = await completeDailyVocabAPI(user.idUser, answerList);
      const fallbackCorrect = answerList.filter((a) => a.isCorrect).length;
      applyCompletionResult(result, fallbackCorrect, answerList.length);
    } catch (err) {
      console.error("Error submitting results:", err);
      setError("Không thể lưu kết quả.");
    }
  };

  const handlePracticeComplete = (childPayload) => {
    if (childPayload && (childPayload.summary || typeof childPayload.total === "number")) {
      applyCompletionResult(childPayload);
      return;
    }
    handleRestart();
  };

  const handleRetryImmediate = () => {
    setShowRetryModal(false);
    void loadDailyVocab();
  };

  const handleRestart = () => {
    setShowQuotaSelector(true);
    setVocabList([]);
  };

  const handleSaveWord = (word) => {
    setWordToSave(word);
    setShowSaveModal(true);
  };

  const currentVocab = vocabList[currentIndex];
  const progress = Object.keys(answers).length;
  const correctCount = Object.values(answers).filter(a => a.isCorrect).length;

  if (showQuotaSelector) {
    if (clozeIntent) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-100 p-4 sm:p-6">
          <div className="max-w-6xl mx-auto space-y-5">
            <header className="space-y-1">
              <span className="inline-block rounded-full bg-[#fef3c7] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#b45309]">
                🧩 Cloze — chọn chủ đề
              </span>
              <h1 className="text-2xl font-black text-slate-800 mt-2">
                Chọn chủ đề để bắt đầu cloze
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                Click chủ đề có cloze passage để vào luyện tập.
              </p>
            </header>
            {loadingTopics ? (
              <div className="flex justify-center py-8">
                <Spin />
              </div>
            ) : clozeTopics.length === 0 ? (
              <div className="bg-white rounded-2xl shadow p-6 text-center text-sm text-slate-500">
                Chưa có chủ đề nào có cloze passage. Nhờ admin tạo trong
                <code className="mx-1 px-1 rounded bg-slate-100">/admin/topics</code>.
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {clozeTopics.map((t) => (
                  <button
                    key={t.idTopic}
                    onClick={() => handleTopicPick(t.idTopic)}
                    className="bg-white rounded-2xl shadow p-4 text-left hover:shadow-lg transition-all border-2 border-transparent hover:border-[#6366f1]"
                  >
                    <div className="font-bold text-slate-800 mb-1 truncate">{t.nameTopic}</div>
                    <div className="flex gap-2 text-xs">
                      <span className="px-2 py-0.5 rounded-full bg-[#eef2ff] text-[#4338ca] font-extrabold">
                        📚 {t.vocabSeedCount ?? 0} từ
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#fef3c7] text-[#b45309] font-extrabold">
                        🧩 {t.clozePassageCount} cloze
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <BookOpen size={32} className="text-purple-600" />
            </div>
            <h1 className="text-2xl font-bold text-slate-800 mb-2">Luyện từ vựng hàng ngày</h1>
            <p className="text-slate-500">Kết hợp ôn từ cũ + học từ mới với SM-2</p>
          </div>

          <div className="mb-6">
            <p className="text-sm font-medium text-slate-700 mb-3">Chọn số từ mỗi ngày:</p>
            <div className="grid grid-cols-4 gap-3">
              {QUOTA_OPTIONS.map(q => (
                <button
                  key={q}
                  onClick={() => setQuota(q)}
                  className={`py-3 rounded-xl font-semibold transition-all ${
                    quota === q
                      ? "bg-purple-600 text-white shadow-lg"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <p className="text-sm font-medium text-slate-700 mb-3">Chọn chế độ:</p>
            <div className="space-y-2">
              {[
                { id: "flashcard", label: "🃏 Flashcard", desc: "Lật thẻ xem nghĩa" },
                { id: "fill", label: "✏️ Điền từ", desc: "Gõ từ để kiểm tra" },
                { id: "multiple", label: "📝 Trắc nghiệm", desc: "Chọn đáp án đúng" },
              ].map(mode => (
                <button
                  key={mode.id}
                  onClick={() => setPracticeMode(mode.id)}
                  className={`w-full p-3 rounded-xl text-left flex items-center gap-3 transition-all ${
                    practiceMode === mode.id
                      ? "bg-purple-50 border-2 border-purple-600"
                      : "bg-slate-50 border-2 border-transparent hover:border-slate-200"
                  }`}
                >
                  <span className="text-lg">{mode.label.split(" ")[0]}</span>
                  <div>
                    <p className="font-medium text-slate-800">{mode.label.split(" ").slice(1).join(" ")}</p>
                    <p className="text-xs text-slate-500">{mode.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={loadDailyVocab}
            className="w-full py-4 bg-purple-600 text-white rounded-xl font-semibold hover:bg-purple-700 transition-colors"
          >
            Bắt đầu luyện tập
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Đang tải từ vựng...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-100">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => setShowQuotaSelector(true)}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  if (isCompleted && summary) {
    const passed = summary.passed !== false;
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#eef2ff] via-[#fafafc] to-[#f3e8ff] p-4">
        <div className="max-w-md mx-auto bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_6px_0_#e6e6ed] p-7 mt-8 text-center">
          <div className="text-6xl mb-3">{passed ? "🎉" : "⚠️"}</div>
          <h2 className="text-2xl font-black text-[#1e1b4b] mb-1.5" style={{ fontFamily: "Nunito, sans-serif" }}>
            {passed ? "Hoàn thành xuất sắc!" : "Chưa đạt mục tiêu hôm nay"}
          </h2>
          <p className="text-xs font-bold text-[#64748b] mb-4">
            {dueCount > 0 && `${dueCount} từ ôn · `}{newCount > 0 && `${newCount} từ mới`}
          </p>

          <div
            className={`rounded-2xl border-2 p-3 mb-5 text-xs font-bold ${
              passed
                ? "bg-[#f0fdf4] border-[#bbf7d0] text-[#047857]"
                : "bg-[#fffbeb] border-[#fcd34d] text-[#b45309]"
            }`}
          >
            {passed ? (
              <>
                ✓ Đã ghi nhận hoàn thành task <strong>Từ vựng</strong> trên Lộ trình học!
                {rewardedXp > 0 && <> · +{rewardedXp} XP ⚡</>}
              </>
            ) : (
              <>
                Độ chính xác <strong>{summary.accuracy ?? 0}%</strong> (cần tối thiểu{" "}
                <strong>{summary.minAccuracy ?? 60}%</strong> với ≥ {summary.minWords ?? 5} từ).
                Các từ sai đã được SM-2 đưa vào danh sách ôn lại.
              </>
            )}
          </div>

          <div className="bg-[#f8fafc] border-2 border-[#e6e6ed] rounded-2xl p-4 mb-6 space-y-2 text-sm">
            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-semibold">Độ chính xác:</span>
              <span className={`font-black ${passed ? "text-emerald-600" : "text-amber-600"}`}>
                {summary.accuracy ?? 0}%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-semibold">Đúng:</span>
              <span className="text-emerald-600 font-extrabold">{summary.correct}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-semibold">Sai:</span>
              <span className="text-rose-600 font-extrabold">{summary.incorrect}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-semibold">Tổng số từ:</span>
              <span className="text-[#4338ca] font-extrabold">{summary.total}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={passed ? handleRestart : handleRetryImmediate}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#6366f1] text-white font-extrabold uppercase tracking-wide text-sm rounded-2xl shadow-[0_4px_0_#4338ca] hover:brightness-110 active:translate-y-[2px] transition-all"
            >
              <RotateCcw size={18} />
              {passed ? "Luyện tập tiếp" : "Làm lại để cải thiện"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/study-planner")}
              className="w-full px-4 py-2.5 bg-white text-[#4338ca] border-2 border-[#e6e6ed] font-extrabold text-xs uppercase tracking-wide rounded-2xl hover:border-[#6366f1] transition-all"
            >
              Về Lộ trình học →
            </button>
          </div>
        </div>

        <AppModal
          open={showRetryModal}
          onClose={() => setShowRetryModal(false)}
          title="Kết quả phiên học chưa tốt"
          subtitle={`Bạn đạt ${summary.accuracy ?? 0}% (${summary.correct}/${summary.total} câu đúng)`}
          icon="⚠️"
          tone="amber"
          size="md"
          footer={
            <>
              <button
                type="button"
                onClick={() => setShowRetryModal(false)}
                className="px-4 py-2 rounded-2xl bg-white text-[#64748b] border-2 border-[#e6e6ed] font-extrabold text-xs uppercase tracking-wide hover:border-[#cbd5e1] transition"
              >
                Để sau
              </button>
              <button
                type="button"
                onClick={handleRetryImmediate}
                className="px-5 py-2 rounded-2xl bg-[#f59e0b] text-white font-extrabold text-xs uppercase tracking-wide shadow-[0_3px_0_#b45309] hover:brightness-105 active:translate-y-[1px] transition"
              >
                🔄 Làm lại & cải thiện ngay
              </button>
            </>
          }
        >
          <div className="space-y-3 text-sm text-[#334155]">
            <p>
              Kết quả lần này chưa đạt ngưỡng tối thiểu (<strong>≥ {summary.minAccuracy ?? 60}%</strong> trên{" "}
              <strong>≥ {summary.minWords ?? 5} từ</strong>), nên nhiệm vụ <strong>Từ vựng hôm nay</strong> sẽ hiển thị trạng thái{" "}
              <span className="inline-block px-2 py-0.5 rounded-lg bg-[#fef3c7] text-[#b45309] font-bold text-xs">
                ⚠ Chưa đạt
              </span>{" "}
              trên Lộ trình học.
            </p>
            <div className="rounded-2xl bg-[#fffbeb] border-2 border-[#fde68a] p-3 text-xs text-[#92400e] font-semibold">
              💡 Thuật toán <strong>SM-2</strong> đã tự động đánh dấu các từ bạn trả lời sai ở mức <strong>Cần ôn lại (WEAK)</strong>. Bạn có muốn làm lại ngay để nhớ chắc và hoàn thành mục tiêu hôm nay không?
            </div>
          </div>
        </AppModal>
      </div>
    );
  }

  if (practiceMode === "fill") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-100 p-4">
        <div className="max-w-md mx-auto">
          <div className="mb-4">
            <button
              onClick={() => setShowQuotaSelector(true)}
              className="flex items-center gap-2 text-purple-600 hover:text-purple-700"
            >
              <ArrowLeft size={20} /> Đổi chế độ
            </button>
          </div>
          <FillInPractice
            count={quota}
            vocabList={vocabList}
            onComplete={handlePracticeComplete}
          />
        </div>
      </div>
    );
  }

  if (practiceMode === "multiple") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-100 p-4">
        <div className="max-w-md mx-auto">
          <div className="mb-4">
            <button
              onClick={() => setShowQuotaSelector(true)}
              className="flex items-center gap-2 text-purple-600 hover:text-purple-700"
            >
              <ArrowLeft size={20} /> Đổi chế độ
            </button>
          </div>
          <MultipleChoicePractice
            count={quota}
            vocabList={vocabList}
            onComplete={handlePracticeComplete}
          />
        </div>
      </div>
    );
  }

  if (!currentVocab) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-100">
        <div className="text-center">
          <BookOpen size={48} className="mx-auto mb-4 text-gray-400" />
          <p className="text-gray-600 mb-4">Không có từ vựng để học hôm nay.</p>
          <button
            onClick={handleRestart}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            Quay lại
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-100 p-4">
      <div className="max-w-md mx-auto mb-4">
        <div className="flex items-center justify-between mb-3">
          <button
            onClick={() => setShowQuotaSelector(true)}
            className="flex items-center gap-2 text-purple-600 hover:text-purple-700"
          >
            <ArrowLeft size={20} /> Đổi
          </button>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Clock size={16} />
            <span>{progress}/{vocabList.length}</span>
          </div>
        </div>

        <div className="w-full bg-white/50 rounded-full h-2 mb-2">
          <div
            className="bg-purple-600 h-2 rounded-full transition-all duration-300"
            style={{ width: `${(progress / vocabList.length) * 100}%` }}
          />
        </div>

        <div className="flex justify-between text-xs text-slate-500">
          <span>Ôn: {dueCount} | Mới: {newCount}</span>
          <span>Đúng: {correctCount}/{progress}</span>
        </div>
      </div>

      <div className="max-w-md mx-auto">
        <div
          className="relative w-full h-96 cursor-pointer"
          onClick={handleFlip}
        >
          <div
            className={`absolute w-full h-full transition-transform duration-500 ${
              isFlipped ? "rotate-y-180" : ""
            }`}
            style={{ transformStyle: "preserve-3d", transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)" }}
          >
            <div
              className="absolute w-full h-full bg-white rounded-2xl shadow-lg p-6 flex flex-col items-center justify-center gap-2"
              style={{ backfaceVisibility: "hidden" }}
            >
              <span className="absolute top-4 left-4 text-xs font-bold text-slate-400 uppercase">
                {currentVocab.isNew ? "Từ mới" : "Ôn tập"}
              </span>
              {currentVocab.imageUrl && (
                <VocabImage
                  src={currentVocab.imageUrl}
                  word={currentVocab.word}
                  size="lg"
                  className="max-w-[260px] !h-36 mb-1"
                  showPlaceholder={false}
                />
              )}
              <h2 className="text-3xl font-bold text-slate-800 text-center">
                {currentVocab.word}
              </h2>
              {currentVocab.phonetic && (
                <p className="text-slate-500 text-lg">/{currentVocab.phonetic}/</p>
              )}
              <p className="absolute bottom-4 text-slate-400 text-sm">Chạm để lật thẻ</p>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleSaveWord(currentVocab);
                }}
                className="absolute top-4 right-4 p-2 hover:bg-slate-100 rounded-full"
              >
                <Star size={20} className="text-yellow-500" />
              </button>
            </div>

            <div
              className="absolute w-full h-full bg-purple-600 rounded-2xl shadow-lg p-6 flex flex-col items-center justify-center text-white"
              style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
            >
              <h2 className="text-2xl font-bold mb-4 text-center">
                {currentVocab.meaning}
              </h2>
              <p className="text-purple-200 text-sm">Tap to flip back</p>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleSaveWord(currentVocab);
                }}
                className="absolute top-4 right-4 p-2 hover:bg-purple-500 rounded-full"
              >
                <Star size={20} className="text-yellow-300" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex gap-4 mt-6">
          <button
            onClick={() => handleAnswer(false)}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-white text-red-500 rounded-xl hover:bg-red-50 transition-colors shadow-lg border-2 border-red-100"
          >
            <X size={24} />
            <span className="font-semibold">Chưa nhớ</span>
          </button>
          <button
            onClick={() => handleAnswer(true)}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-4 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-colors shadow-lg"
          >
            <Check size={24} />
            <span className="font-semibold">Đã nhớ</span>
          </button>
        </div>
      </div>

      <SaveWordModal
        isOpen={showSaveModal}
        onClose={() => setShowSaveModal(false)}
        word={wordToSave}
        user={user}
        onSaved={() => {
          // Dispatch a global event so other pages (e.g. vocabulary.jsx "Saved" tab)
          // can refresh their cached saved-list without re-mounting.
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("vocab-saved"));
          }
        }}
      />
    </div>
  );
};

export default VocabDaily;