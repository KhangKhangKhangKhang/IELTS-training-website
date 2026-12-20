import React, { useState, useEffect } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/context/authContext";
import API from "@/services/axios.custom";
import { ArrowLeft, Check, X } from "lucide-react";
import {
  getGrammarPracticeByTopicAPI,
  submitGrammarAnswerAPI,
} from "@/services/apiGrammar";

const GrammarPractice = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const topic = searchParams.get('topic');
  const initialCategoryId = location.state?.categoryId;
  const isLevelTest = location.state?.levelTest === true;
  const [exercises, setExercises] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState("");
  const [selectedChoice, setSelectedChoice] = useState(null);
  const [answers, setAnswers] = useState({}); // { [exerciseId]: { isCorrect, correctAnswer, explanation, srInterval } }
  const [showResult, setShowResult] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isCompleted, setIsCompleted] = useState(false);
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    loadExercises();
  }, []);

  const loadExercises = async () => {
    try {
      let res;
      if (topic) {
        res = await getGrammarPracticeByTopicAPI(topic, 10);
        setExercises(res.data || []);
      } else {
        // /grammar/practice/random returns exercises with `correct` field
        // stripped — must submit per-answer via submitGrammarAnswerAPI.
        res = await API.get(`/grammar/practice/random?idUser=${user?.idUser}&count=10`);
        setExercises(res.data?.data || []);
      }
      setLoading(false);
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  // Submit single answer to BE for grading. BE strips correct/answer from
  // exercise content on delivery so client comparison is not possible.
  const handleSubmit = async () => {
    const current = exercises[currentIndex];
    if (!current || submitting) return;

    setSubmitting(true);
    try {
      const answerText = current.type === 'multiple_choice'
        ? String(selectedChoice ?? '')
        : userAnswer;

      const data = await submitGrammarAnswerAPI(
        current.idGrammar,
        current.id,
        answerText,
      );
      const payload = data?.data ?? data;
      setAnswers((prev) => ({
        ...prev,
        [current.id]: {
          isCorrect: !!payload?.isCorrect,
          correctAnswer: payload?.correctAnswer ?? '',
          explanation: payload?.explanation ?? '',
          srInterval: payload?.srInterval,
        },
      }));
      setShowResult(true);
    } catch (err) {
      console.error(err);
      // Graceful fallback: mark incorrect so user can move on
      setAnswers((prev) => ({
        ...prev,
        [current.id]: {
          isCorrect: false,
          correctAnswer: '',
          explanation: 'Không thể chấm bài. Vui lòng thử lại.',
        },
      }));
      setShowResult(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (currentIndex < exercises.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setUserAnswer("");
      setSelectedChoice(null);
      setShowResult(false);
    } else {
      finishPractice();
    }
  };

  // Summary is computed from per-answer BE results. No bulk submit needed —
  // each answer was already graded server-side in handleSubmit.
  const finishPractice = () => {
    const entries = Object.values(answers);
    const correct = entries.filter((a) => a.isCorrect).length;
    setSummary({ correct, total: entries.length });
    setIsCompleted(true);
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>;

  if (isCompleted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
        <div className="max-w-lg mx-auto bg-white rounded-2xl p-8 shadow-lg text-center">
          <h2 className="text-3xl font-bold mb-4">Hoàn thành!</h2>
          <p className="text-2xl mb-6">
            <span className="text-green-600 font-bold">{summary?.correct || 0}</span>
            <span className="text-gray-400">/</span>
            <span className="text-gray-600 font-bold">{summary?.total || 10}</span>
            <span className="text-gray-500 text-lg"> đúng</span>
          </p>
          <div className="flex gap-4 justify-center">
            <button
              onClick={() => navigate('/grammar')}
              className="px-6 py-3 bg-gray-200 text-gray-700 rounded-xl hover:bg-gray-300"
            >
              Quay lại Grammar
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700"
            >
              Luyện tiếp
            </button>
          </div>
        </div>
      </div>
    );
  }

  const current = exercises[currentIndex];
  const progress = Object.keys(answers).length;
  const currentAnswer = answers[current?.id];

  if (!current) return <div className="p-6">No exercises available</div>;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <button onClick={() => navigate('/grammar')} className="p-2 bg-white rounded-xl hover:bg-gray-100">
            <ArrowLeft size={24} />
          </button>
          <h1 className="text-2xl font-bold">Luyện Grammar</h1>
        </div>

        {/* Progress */}
        <div className="bg-white rounded-xl p-4 mb-4">
          <div className="flex justify-between text-sm mb-2">
            <span>Câu {currentIndex + 1}/{exercises.length}</span>
            <span>{progress} đã trả lời</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-purple-600 h-2 rounded-full transition-all"
              style={{ width: `${(currentIndex / exercises.length) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Exercise */}
        <div className="bg-white rounded-xl p-6 shadow-lg mb-4">
          <div className="mb-2">
            <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">
              {current.type.replace('_', ' ').toUpperCase()}
            </span>
            <span className="text-xs text-gray-400 ml-2">{current.title}</span>
          </div>

          {/* error_correction: Show wrong, user types correct */}
          {current.type === 'error_correction' && (
            <div>
              <p className="text-gray-600 mb-4">Sửa câu sau:</p>
              <p className="text-xl font-medium text-red-600 mb-4 line-through">{current.content.wrong}</p>
              {showResult ? (
                <div className={`p-4 rounded-xl ${currentAnswer?.isCorrect ? 'bg-green-50' : 'bg-red-50'}`}>
                  {currentAnswer?.isCorrect ? (
                    <p className="text-green-600 font-bold">Đúng!</p>
                  ) : (
                    <div>
                      <p className="text-red-600 font-bold mb-2">Sai!</p>
                      <p className="text-sm">Đáp án: <span className="font-bold">{currentAnswer?.correctAnswer}</span></p>
                      {currentAnswer?.explanation && (
                        <p className="text-xs text-gray-500 mt-1">{currentAnswer.explanation}</p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !submitting && handleSubmit()}
                    className="flex-1 p-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 outline-none"
                    placeholder="Nhập câu đúng..."
                    autoFocus
                    disabled={submitting}
                  />
                  <button
                    onClick={handleSubmit}
                    disabled={submitting || !userAnswer}
                    className="px-6 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-50"
                  >
                    {submitting ? '...' : 'Kiểm tra'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* cloze: Fill in the blank */}
          {current.type === 'cloze' && (
            <div>
              <p className="text-gray-600 mb-4">Điền từ vào chỗ trống:</p>
              <p className="text-xl mb-4">
                {current.content.sentence?.replace('___', '______')}
              </p>
              {current.content.hint && (
                <p className="text-xs text-gray-400 mb-2">Gợi ý: {current.content.hint}</p>
              )}
              {showResult ? (
                <div className={`p-4 rounded-xl ${currentAnswer?.isCorrect ? 'bg-green-50' : 'bg-red-50'}`}>
                  {currentAnswer?.isCorrect ? (
                    <p className="text-green-600 font-bold">Đúng!</p>
                  ) : (
                    <div>
                      <p className="text-red-600 font-bold mb-2">Sai!</p>
                      <p className="text-sm">Đáp án: <span className="font-bold">{currentAnswer?.correctAnswer}</span></p>
                      {currentAnswer?.explanation && (
                        <p className="text-xs text-gray-500 mt-1">{currentAnswer.explanation}</p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !submitting && handleSubmit()}
                    className="flex-1 p-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 outline-none"
                    placeholder="Nhập từ..."
                    autoFocus
                    disabled={submitting}
                  />
                  <button
                    onClick={handleSubmit}
                    disabled={submitting || !userAnswer}
                    className="px-6 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-50"
                  >
                    {submitting ? '...' : 'Kiểm tra'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* transformation: Transform based on instruction */}
          {current.type === 'transformation' && (
            <div>
              <p className="text-gray-600 mb-2">Chuyển đổi câu:</p>
              <p className="text-lg mb-2">{current.content.prompt}</p>
              <p className="text-sm text-purple-600 mb-4">{current.content.instruction}</p>
              {showResult ? (
                <div className={`p-4 rounded-xl ${currentAnswer?.isCorrect ? 'bg-green-50' : 'bg-red-50'}`}>
                  {currentAnswer?.isCorrect ? (
                    <p className="text-green-600 font-bold">Đúng!</p>
                  ) : (
                    <div>
                      <p className="text-red-600 font-bold mb-2">Sai!</p>
                      <p className="text-sm">Đáp án: <span className="font-bold">{currentAnswer?.correctAnswer}</span></p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={userAnswer}
                    onChange={(e) => setUserAnswer(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !submitting && handleSubmit()}
                    className="flex-1 p-3 border-2 border-gray-200 rounded-xl focus:border-purple-500 outline-none"
                    placeholder="Nhập câu..."
                    autoFocus
                    disabled={submitting}
                  />
                  <button
                    onClick={handleSubmit}
                    disabled={submitting || !userAnswer}
                    className="px-6 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-50"
                  >
                    {submitting ? '...' : 'Kiểm tra'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* multiple_choice: Select from options */}
          {current.type === 'multiple_choice' && (
            <div>
              <p className="text-lg mb-4">{current.content.question}</p>
              <div className="space-y-2">
                {current.content.options?.map((option, idx) => {
                  let buttonClass = 'bg-slate-100 hover:bg-slate-200 border-slate-200';
                  if (showResult) {
                    // BE returns correctAnswer as the text of the right option;
                    // mark the option that matches it as green. The picked
                    // option (if any) shows red if wrong.
                    const isThisCorrect = option === currentAnswer?.correctAnswer;
                    const isPicked = selectedChoice === idx;
                    if (isThisCorrect) {
                      buttonClass = 'bg-green-100 border-green-500 text-green-700';
                    } else if (isPicked && !isThisCorrect) {
                      buttonClass = 'bg-red-100 border-red-500 text-red-700';
                    }
                  } else if (selectedChoice === idx) {
                    buttonClass = 'bg-purple-100 border-purple-500';
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        if (!showResult && !submitting) {
                          setSelectedChoice(idx);
                          setUserAnswer(String(idx));
                        }
                      }}
                      className={`w-full p-3 rounded-xl border-2 text-left ${buttonClass}`}
                      disabled={showResult || submitting}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
              {showResult && (
                <div className={`mt-4 p-3 rounded-xl ${currentAnswer?.isCorrect ? 'bg-green-50' : 'bg-red-50'}`}>
                  {currentAnswer?.isCorrect ? (
                    <p className="text-green-600 font-bold">Đúng!</p>
                  ) : (
                    <div>
                      <p className="text-red-600 font-bold">Sai!</p>
                      {currentAnswer?.correctAnswer && (
                        <p className="text-sm">Đáp án: <span className="font-bold">{currentAnswer.correctAnswer}</span></p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4">
          {!showResult ? (
            <button
              onClick={handleSubmit}
              disabled={submitting || (current.type === 'multiple_choice' ? selectedChoice === null : !userAnswer)}
              className="flex-1 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700 disabled:opacity-50"
            >
              {submitting ? 'Đang chấm...' : 'Kiểm tra'}
            </button>
          ) : (
            <button
              onClick={handleNext}
              className="flex-1 py-3 bg-purple-600 text-white rounded-xl hover:bg-purple-700"
            >
              {currentIndex < exercises.length - 1 ? 'Câu tiếp theo' : 'Hoàn thành'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default GrammarPractice;
