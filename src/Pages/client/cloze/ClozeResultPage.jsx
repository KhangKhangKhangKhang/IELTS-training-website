import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router";
import { Spin, Button } from "antd";
import { getClozeAttemptAPI } from "@/services/apiCloze";
import ClozePassageView from "@/components/cloze/ClozePassageView";
import ClozeAttemptSummary from "@/components/cloze/ClozeAttemptSummary";

const ClozeResultPage = () => {
  const { idAttempt } = useParams();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getClozeAttemptAPI(idAttempt)
      .then((data) => {
        if (!cancelled) setAttempt(data);
      })
      .catch(() => {
        if (!cancelled) navigate("/cloze", { replace: true });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [idAttempt, navigate]);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Spin size="large" />
      </div>
    );
  }

  if (!attempt) {
    return <div className="max-w-3xl mx-auto px-4 py-6">Không tìm thấy kết quả.</div>;
  }

  const answers = {};
  attempt.results.forEach((r) => {
    answers[r.idClozeBlank] = r.userAnswer;
  });

  const blanks = attempt.results.map((r) => ({
    idClozeBlank: r.idClozeBlank,
    position: r.blank?.position ?? 0,
    correctAnswer: r.blank?.correctAnswer ?? r.blank?.vocabSeed?.word ?? null,
  }));

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-semibold mb-2">{attempt.passage.title}</h1>
      <ClozeAttemptSummary correct={attempt.correctCount} total={attempt.totalBlanks} />

      <ClozePassageView
        passageText={attempt.passage.passageText}
        blanks={blanks}
        answers={answers}
        results={attempt.results}
        disabled
      />

      <div className="mt-6 flex justify-between">
        <Button onClick={() => navigate(`/cloze/${attempt.passage.idClozePassage}`)}>
          Làm lại
        </Button>
        <Button type="primary" onClick={() => navigate("/cloze")}>
          Danh sách passage
        </Button>
      </div>
    </div>
  );
};

export default ClozeResultPage;
