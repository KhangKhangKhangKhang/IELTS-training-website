import React, { useEffect, useState } from "react";
import { message } from "antd";
import { useAuth } from "@/context/authContext";
import { IELTSTeacherGradingQueue } from "@/components/magicpath/ielts-teacher-grading-queue/IELTSTeacherGradingQueue";
import {
  claimTicketAPI,
  unclaimTicketAPI,
  getTicketDetailAPI,
  submitTeacherScoreAPI,
} from "@/services/apiTeacherQueue";
import {
  getAllTicketsAdminAPI,
  getTicketStatsAPI,
} from "@/services/apiTeacherReview";

/**
 * teacherReviewManager (admin) — thin data wrapper around the MagicPath
 * `IELTSTeacherGradingQueue` component. The MagicPath canvas is purely
 * visual; this layer fetches real tickets + stats and adapts the shape
 * to what the queue expects.
 */
const TeacherReviewManager = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [counts, setCounts] = useState({
    PENDING: 0,
    CLAIMED: 0,
    IN_PROGRESS: 0,
    COMPLETED: 0,
    CANCELLED: 0,
  });
  const [loading, setLoading] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [ticketsRes, statsRes] = await Promise.allSettled([
        getAllTicketsAdminAPI({ page: 1, limit: 200 }),
        getTicketStatsAPI(),
      ]);

      if (ticketsRes.status === "fulfilled") {
        const list = ticketsRes.value?.items ?? ticketsRes.value?.data ?? ticketsRes.value ?? [];
        setTickets(Array.isArray(list) ? list.map(normalizeTicket) : []);
      }
      if (statsRes.status === "fulfilled") {
        const s = statsRes.value;
        setCounts({
          PENDING: s?.PENDING ?? s?.pending ?? 0,
          CLAIMED: s?.CLAIMED ?? s?.claimed ?? 0,
          IN_PROGRESS: s?.IN_PROGRESS ?? s?.inProgress ?? 0,
          COMPLETED: s?.COMPLETED ?? s?.completed ?? 0,
          CANCELLED: s?.CANCELLED ?? s?.cancelled ?? 0,
        });
      }
    } catch (e) {
      console.error("teacherReviewManager fetch failed", e);
      message.error("Không tải được danh sách chấm bài");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleClaim = async (ticket) => {
    if (!user?.idUser) throw new Error("No user");
    try {
      await claimTicketAPI(user.idUser, ticket.id);
      message.success("Đã nhận bài");
      await fetchAll();
    } catch (e) {
      message.error("Nhận bài thất bại");
      throw e;
    }
  };

  const handleUnclaim = async (ticket) => {
    if (!user?.idUser) throw new Error("No user");
    try {
      await unclaimTicketAPI(user.idUser, ticket.id);
      message.success("Đã trả lại bài");
      await fetchAll();
    } catch (e) {
      message.error("Trả bài thất bại");
      throw e;
    }
  };

  const loadDetail = async (ticket) => {
    const response = await getTicketDetailAPI(ticket.id);
    return response?.data ?? response;
  };

  const handleSubmit = async (ticket, payload) => {
    if (!user?.idUser) throw new Error("No user");
    try {
      await submitTeacherScoreAPI(user.idUser, ticket.id, payload);
      message.success("Đã nộp điểm");
      await fetchAll();
    } catch (e) {
      message.error("Nộp điểm thất bại");
      throw e;
    }
  };

  return (
    <IELTSTeacherGradingQueue
      tickets={tickets}
      counts={counts}
      loading={loading}
      onClaim={handleClaim}
      onUnclaim={handleUnclaim}
      onLoadDetail={loadDetail}
      onSubmit={handleSubmit}
    />
  );
};

// Map backend ticket shape to what the MagicPath queue expects.
const normalizeTicket = (t) => {
  const status = (t.status ?? "PENDING").toUpperCase();
  const dateRaw = t.submittedAt || t.claimedAt || t.createdAt;
  const aiRaw = t.aiBandScore ?? t.aiBand;
  const teacherRaw = t.teacherBandScore ?? t.teacherBand;
  return {
    id: t.idTicket ?? t.id,
    type: (t.type ?? t.testType ?? "WRITING").toUpperCase(),
    student:
      t.testResult?.user?.nameUser ??
      t.student?.nameUser ??
      t.studentName ??
      t.userName ??
      "Student",
    test: t.testResult?.test?.title ?? t.testTitle ?? t.testName ?? "—",
    aiBand: aiRaw == null ? null : Number(aiRaw),
    teacherBand: teacherRaw == null ? null : Number(teacherRaw),
    status,
    date: dateRaw ? new Date(dateRaw).toLocaleDateString("vi-VN") : "—",
    teacher:
      t.teacher?.nameUser?.trim() ||
      t.teacher?.email?.trim() ||
      t.teacherName?.trim() ||
      null,
    teacherEmail: t.teacher?.email?.trim() || t.teacherEmail?.trim() || null,
    teacherId: t.idTeacher ?? t.teacher?.idUser ?? null,
    commission: t.commissionAmount ?? t.commission ?? null,
  };
};

export default TeacherReviewManager;
