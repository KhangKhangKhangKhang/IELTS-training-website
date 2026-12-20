"use client";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/context/authContext";
import {
  getAllPendingTicketsAPI,
  claimTicketAPI,
  unclaimTicketAPI,
  getTicketDetailAPI,
  getTeacherQueueAPI,
  submitTeacherScoreAPI,
  getTeacherCompletedTicketsAPI,
} from "@/services/apiTeacherQueue";
import { IELTSTeacherGradingQueue } from "@/components/magicpath/ielts-teacher-grading-queue/IELTSTeacherGradingQueue";

// Normalize raw ticket → canvas shape.
// Raw keys observed: idTicket, type, status, aiBandScore, teacherBandScore, commissionAmount,
// createdAt / claimedAt / submittedAt, testResult.user.nameUser, testResult.test.title, teacherName.
function normalizeTicket(t, currentUser) {
  const status = (t.status || "PENDING").toUpperCase();
  const dateRaw = t.submittedAt || t.claimedAt || t.createdAt;
  const date = dateRaw
    ? new Date(dateRaw).toLocaleDateString("vi-VN")
    : "—";
  const ownName = currentUser?.nameUser?.trim() || currentUser?.email?.trim() || null;
  const teacher =
    t.teacher?.nameUser?.trim() ||
    t.teacher?.email?.trim() ||
    t.teacherName?.trim() ||
    (status === "PENDING" ? null : ownName);
  const teacherEmail =
    t.teacher?.email?.trim() ||
    t.teacherEmail?.trim() ||
    (status === "PENDING" ? null : currentUser?.email?.trim() || null);
  return {
    id: t.idTicket,
    type: (t.type || "WRITING").toUpperCase(),
    student: t.testResult?.user?.nameUser || t.studentName || "Student",
    test: t.testResult?.test?.title || t.testTitle || "—",
    aiBand: t.aiBandScore == null ? null : Number(t.aiBandScore),
    teacherBand: t.teacherBandScore ?? null,
    status,
    date,
    teacher,
    teacherEmail,
    commission: t.commissionAmount ?? null,
  };
}

const TeacherQueueView = () => {
  const { user } = useAuth();
  const [pendingRaw, setPendingRaw] = useState([]);
  const [claimedRaw, setClaimedRaw] = useState([]);
  const [inProgressRaw, setInProgressRaw] = useState([]);
  const [completedRaw, setCompletedRaw] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    if (!user?.idUser) return;
    setLoading(true);
    try {
      // 1) Pending: open queue, no teacher filter
      const pendingRes = await getAllPendingTicketsAPI({ status: "PENDING" });
      const pendingArr = Array.isArray(pendingRes)
        ? pendingRes
        : pendingRes?.data || [];

      // 2) Claimed, in progress and completed come from teacher-specific endpoints
      const [queueRes, completedRes] = await Promise.allSettled([
        getTeacherQueueAPI(user.idUser),
        getTeacherCompletedTicketsAPI(user.idUser),
      ]);

      const queueArr =
        queueRes.status === "fulfilled"
          ? Array.isArray(queueRes.value)
            ? queueRes.value
            : queueRes.value?.data || []
          : [];
      const completedArr =
        completedRes.status === "fulfilled"
          ? Array.isArray(completedRes.value)
            ? completedRes.value
            : completedRes.value?.data || []
          : [];

      // Split teacher queue into CLAIMED vs IN_PROGRESS (apiTeacherQueue returns
      // tickets owned by the teacher in those two states)
      const claimedOnly = queueArr.filter((t) => (t.status || "").toUpperCase() === "CLAIMED");
      const inProgressOnly = queueArr.filter(
        (t) => (t.status || "").toUpperCase() === "IN_PROGRESS",
      );

      setPendingRaw(pendingArr);
      setClaimedRaw(claimedOnly);
      setInProgressRaw(inProgressOnly);
      setCompletedRaw(completedArr);

    } catch (err) {
      console.error("[TeacherQueueView] fetchAll failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.idUser]);

  const tickets = useMemo(
    () => [
      ...pendingRaw.map((t) => normalizeTicket(t, user)),
      ...claimedRaw.map((t) => normalizeTicket(t, user)),
      ...inProgressRaw.map((t) => normalizeTicket(t, user)),
      ...completedRaw.map((t) => normalizeTicket(t, user)),
    ],
    [pendingRaw, claimedRaw, inProgressRaw, completedRaw, user],
  );

  const counts = useMemo(
    () => ({
      PENDING: pendingRaw.length,
      CLAIMED: claimedRaw.length,
      IN_PROGRESS: inProgressRaw.length,
      COMPLETED: completedRaw.length,
    }),
    [pendingRaw, claimedRaw, inProgressRaw, completedRaw],
  );

  const handleClaim = async (t) => {
    if (!user?.idUser) throw new Error("No user");
    await claimTicketAPI(user.idUser, t.id);
    await fetchAll();
  };

  const handleUnclaim = async (t) => {
    if (!user?.idUser) throw new Error("No user");
    await unclaimTicketAPI(user.idUser, t.id);
    await fetchAll();
  };

  const loadDetail = async (ticket) => {
    const response = await getTicketDetailAPI(ticket.id);
    return response.data;
  };

  const handleSubmit = async (ticket, payload) => {
    if (!user?.idUser) throw new Error("No user");
    await submitTeacherScoreAPI(user.idUser, ticket.id, payload);
    await fetchAll();
  };

  return (
    <IELTSTeacherGradingQueue
      tickets={tickets}
      counts={counts}
      onClaim={handleClaim}
      onUnclaim={handleUnclaim}
      onLoadDetail={loadDetail}
      onSubmit={handleSubmit}
      loading={loading}
    />
  );
};

export default TeacherQueueView;
