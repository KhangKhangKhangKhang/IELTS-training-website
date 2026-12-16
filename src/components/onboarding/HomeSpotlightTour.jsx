import React, { useMemo } from "react";
import { Tour } from "antd";
import { markTourCompleted } from "@/lib/onboardingState";

function getVisibleTarget(selector) {
  if (typeof document === "undefined") return null;
  const el = document.querySelector(selector);
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;
  return el;
}

const HomeSpotlightTour = ({ open, onClose, idUser }) => {
  const handleFinish = () => {
    if (idUser) markTourCompleted(idUser);
    onClose?.();
  };

  const steps = useMemo(
    () => [
      {
        title: "Thanh điều hướng chính của AIELTS",
        description:
          "Truy cập nhanh 6 khu vực cốt lõi: Trang Chủ, Giải Đề 4 kỹ năng, Diễn đàn, Kho Từ Vựng, Ngữ pháp và Lộ trình học AI.",
        target: () => getVisibleTarget('[data-tour="nav-links"]'),
        placement: "bottom",
      },
      {
        title: "Hồ sơ năng lực 4 kỹ năng & Điểm số",
        description:
          "Theo dõi tiến độ đánh giá đầu vào (0/4 → 4/4) và độ chính xác của AI Study Planner. Hoàn thành 1 kỹ năng để mở khóa lộ trình ngay, làm đủ 4 kỹ năng để đạt độ chính xác 100%.",
        target: () =>
          getVisibleTarget('[data-tour="assessment-banner"]') ||
          getVisibleTarget('[data-tour="skills-section"]'),
        placement: "bottom",
      },
      {
        title: "Kế hoạch học hôm nay (AI Study Planner)",
        description:
          "Hệ thống tự chia bài tập hàng ngày theo band hiện tại và ngày thi mục tiêu. Bấm vào từng nhiệm vụ để học và tick hoàn thành.",
        target: () => getVisibleTarget('[data-tour="today-plan"]'),
        placement: "top",
      },
      {
        title: "Điểm yếu ngữ pháp & Bài thi gợi ý",
        description:
          "Sau mỗi bài làm, AI tự tổng hợp các lỗi ngữ pháp và dạng câu hỏi hay sai để đề xuất đúng bài cần ôn.",
        target: () => getVisibleTarget('[data-tour="weakness-section"]'),
        placement: "top",
      },
      {
        title: "Chuỗi ngày học (Streak) & Động lực mỗi ngày",
        description:
          "Giữ nhịp học đều đặn mỗi ngày để tích XP, tăng cấp độ thành viên và không bị đứt chuỗi streak.",
        target: () => getVisibleTarget('[data-tour="streak-sidebar"]'),
        placement: "left",
      },
      {
        title: "Hồ sơ cá nhân & AI Chatbot 24/7",
        description:
          "Bấm tên của bạn ở góc trên phải để cập nhật hồ sơ, hoặc mở bong bóng AI Chatbot ở góc dưới phải để hỏi đáp IELTS bất cứ lúc nào!",
        target: () => getVisibleTarget('[data-tour="nav-profile"]'),
        placement: "bottomLeft",
      },
    ],
    [],
  );

  return (
    <Tour
      open={open}
      onClose={handleFinish}
      onFinish={handleFinish}
      steps={steps}
      mask={{ color: "rgba(15, 23, 42, 0.55)" }}
      indicatorsRender={(current, total) => (
        <span className="text-xs font-bold text-[#64748b]">
          Bước {current + 1} / {total}
        </span>
      )}
    />
  );
};

export default HomeSpotlightTour;
