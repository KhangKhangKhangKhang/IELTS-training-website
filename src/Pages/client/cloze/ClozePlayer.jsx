import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router";
import { Spin, Button, message } from "antd";
import {
  startClozeAttemptAPI,
  submitClozeAttemptAPI,
  getClozePassageDetailAPI,
} from "@/services/apiCloze";
import ClozePassageView from "@/components/cloze/ClozePassageView";

const ClozePlayer = () => {
  const { idPassage } = useParams();
  const navigate = useNavigate();
  const [passage, setPassage] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const detail = await getClozePassageDetailAPI(idPassage);
        if (cancelled) return;
        setPassage(detail);

        const att = await startClozeAttemptAPI(idPassage);
        if (cancelled) return;
        setAttempt(att);

        const empty = {};
        att.blanks.forEach((b) => {
          empty[b.idClozeBlank] = "";
        });
        setAnswers(empty);
      } catch (err) {
        if (!cancelled) message.error(err?.message ?? "Không thể tải passage");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [idPassage]);

  const handleChange = (idClozeBlank, value) => {
    setAnswers((prev) => ({ ...prev, [idClozeBlank]: value }));
  };

  const handleSubmit = async () => {
    if (!attempt) return;
    const unfilled = attempt.blanks.filter((b) => !answers[b.idClozeBlank]?.trim());
    if (unfilled.length > 0) {
      message.warning(`Còn ${unfilled.length} chỗ trống chưa điền`);
      return;
    }

    setSubmitting(true);
    try {
      const payload = attempt.blanks.map((b) => ({
        idClozeBlank: b.idClozeBlank,
        userAnswer: answers[b.idClozeBlank],
      }));
      const result = await submitClozeAttemptAPI(attempt.idClozeAttempt, payload);
      navigate(`/cloze/${idPassage}/result/${result.idClozeAttempt}`);
    } catch (err) {
      message.error(err?.message ?? "Submit thất bại");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Spin size="large" />
      </div>
    );
  }

  if (!passage || !attempt) {
    return <div className="max-w-3xl mx-auto px-4 py-6">Không thể tải passage.</div>;
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-semibold mb-4">{passage.title}</h1>
      <ClozePassageView
        passageText={passage.passageText}
        blanks={attempt.blanks}
        answers={answers}
        onChange={handleChange}
        disabled={false}
      />
      <div className="mt-6 flex justify-end">
        <Button type="primary" size="large" onClick={handleSubmit} loading={submitting}>
          Nộp bài
        </Button>
      </div>
    </div>
  );
};

export default ClozePlayer;
