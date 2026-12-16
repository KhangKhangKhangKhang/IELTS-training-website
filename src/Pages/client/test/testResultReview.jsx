import { useParams, useNavigate } from "react-router";
import { useRef } from "react";
import { message } from "antd";
import { IELTSTestResultReview } from "@/components/magicpath/ielts-test-result-review/IELTSTestResultReview";
import { useAuth } from "@/context/authContext";
import { examAttemptPath } from "@/lib/examAttempt";
import { getTestResultByIdAPI, StartTestAPI } from "@/services/apiDoTest";

const TestResultReview = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const retaking = useRef(false);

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
      onBack={() => navigate("/test")}
      onRetake={handleRetake}
    />
  );
};

export default TestResultReview;
