import { useState } from "react";
import { buildTeacherScore, TEACHER_RUBRICS } from "@/lib/teacherGrading";
import { PillButton } from "./queueUI";

const BANDS = Array.from({ length: 19 }, (_, index) => index / 2);
const PANEL_CLASSES = "bg-white rounded-2xl border-2 border-[#e6e6ed] p-4";

function WritingSubmission({ detail }) {
  const tasks = detail.test?.writingTasks ?? [];
  const submissions = detail.testResult?.writingSubmissions ?? [];
  if (!tasks.length) {
    return (
      <section className={PANEL_CLASSES}>
        <h3 className="font-extrabold">Student submission</h3>
        {submissions.map((submission) => (
          <p key={submission.idWritingTask} className="mt-2 whitespace-pre-wrap">{submission.submissionText}</p>
        ))}
        {!submissions.length && <p className="mt-2 whitespace-pre-wrap">{detail.submissionContent || "No submission available."}</p>}
      </section>
    );
  }
  return tasks.map((task) => {
    const submission = submissions.find((item) => item.idWritingTask === task.idWritingTask);
    const text = submission?.submissionText ?? (tasks.length === 1 ? detail.submissionContent : null);
    return (
      <section key={task.idWritingTask} className={PANEL_CLASSES}>
        <h3 className="font-extrabold">{task.title || task.taskType}</h3>
        <h4 className="mt-3 text-xs font-bold uppercase text-[#64748b]">Prompt</h4>
        <p className="mt-1 whitespace-pre-wrap">{task.instructions || "No prompt available."}</p>
        {task.image && <img src={task.image} alt="Writing task illustration" className="mt-2 max-h-64 max-w-full" />}
        <h4 className="mt-3 text-xs font-bold uppercase text-[#64748b]">Student submission</h4>
        <p className="mt-1 whitespace-pre-wrap">{text || "No submission available."}</p>
      </section>
    );
  });
}

function SpeakingSubmission({ detail }) {
  const tasks = detail.test?.speakingTasks ?? [];
  const submissions = detail.testResult?.speakingSubmissions ?? [];
  if (!tasks.length) {
    return (
      <section className={PANEL_CLASSES}>
        <h3 className="font-extrabold">Student recordings</h3>
        {submissions.map((item) => (
          <audio key={item.idSpeakingSubmission} src={item.audioUrl} controls className="mt-2 w-full" />
        ))}
        {!submissions.length && (detail.submissionContent
          ? <audio src={detail.submissionContent} controls className="mt-2 w-full" />
          : <p className="mt-2">No recording available.</p>)}
      </section>
    );
  }
  return tasks.map((task) => {
    const recordings = submissions.filter((item) => item.idSpeakingTask === task.idSpeakingTask && item.audioUrl);
    const questions = [...(task.questions ?? [])].sort((first, second) => first.order - second.order);
    return (
      <section key={task.idSpeakingTask} className={PANEL_CLASSES}>
        <h3 className="font-extrabold">{task.title || task.part}</h3>
        {questions.map((question) => (
          <div key={question.idSpeakingQuestion} className="mt-2">
            <p className="whitespace-pre-wrap">{question.prompt || question.topic}</p>
            {Array.isArray(question.subPrompts) && (
              <ul className="list-disc pl-5">
                {question.subPrompts.map((prompt, index) => <li key={index}>{prompt}</li>)}
              </ul>
            )}
          </div>
        ))}
        <h4 className="mt-3 text-xs font-bold uppercase text-[#64748b]">Student recordings</h4>
        {recordings.map((item) => (
          <audio key={item.idSpeakingSubmission} src={item.audioUrl} controls className="mt-2 w-full" />
        ))}
        {!recordings.length && <p className="mt-1">No recording available.</p>}
      </section>
    );
  });
}

export function ScoringDrawer({ ticket, detail, onClose, onSubmit }) {
  const readOnly = detail.status === "COMPLETED" || ticket.status === "COMPLETED";
  const [band, setBand] = useState("");
  const [comments, setComments] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const type = detail.type || ticket.type;
  const rubric = TEACHER_RUBRICS[type];
  const payload = buildTeacherScore(type, band, comments);
  const aiBand = detail.aiBandScore ?? ticket.aiBand;
  const teacherName =
    detail.teacher?.nameUser?.trim() ||
    detail.teacher?.email?.trim() ||
    ticket.teacher ||
    null;

  const submit = async (event) => {
    event.preventDefault();
    if (readOnly || !payload || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await onSubmit(payload);
    } catch {
      setError("Score submission failed. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={submitting ? undefined : onClose} />
      <section aria-modal="true" role="dialog" aria-labelledby="teacher-grading-title" className="relative w-full max-w-2xl h-full bg-[#f8f8fc] overflow-y-auto shadow-2xl">
        <header className="sticky top-0 bg-white border-b-2 border-[#e6e6ed] px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 id="teacher-grading-title" className="text-lg font-black text-[#1e1b4b]">{readOnly ? "Review grade" : "Grade test"}</h2>
            <p className="text-xs text-[#64748b] font-medium">
              {ticket.student} · {ticket.test}
              {teacherName ? ` · Giáo viên: ${teacherName}` : ""}
            </p>
          </div>
          <button type="button" onClick={onClose} disabled={submitting} aria-label="Close grading drawer" className="w-9 h-9 rounded-xl hover:bg-[#f1f1f6] text-[#64748b] font-black">×</button>
        </header>

        <form onSubmit={submit} className="p-6 space-y-4 text-sm text-[#334155]">
          {type === "WRITING" ? <WritingSubmission detail={detail} /> : <SpeakingSubmission detail={detail} />}

          {aiBand != null && (
            <section className="bg-[#eef2ff] rounded-2xl border-2 border-[#c7d2fe] p-4">
              <h3 className="font-extrabold text-[#4338ca]">AI suggestion · Band {Number(aiBand).toFixed(1)}</h3>
              {rubric?.map(([key, label]) => typeof detail.aiFeedback?.[key] === "string" && (
                <p key={key} className="mt-2 whitespace-pre-wrap"><strong>{label}</strong> {detail.aiFeedback[key]}</p>
              ))}
            </section>
          )}

          {readOnly ? (
            <section className={PANEL_CLASSES}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-extrabold text-[#1e1b4b]">
                  Teacher band {detail.teacherBandScore ?? ticket.teacherBand ?? "—"}
                </h3>
                {teacherName && (
                  <p className="text-xs font-bold text-[#475569]">
                    Giáo viên chấm: <span className="text-[#1e1b4b]">{teacherName}</span>
                  </p>
                )}
              </div>
              {rubric?.map(([key, label]) => typeof detail.teacherFeedback?.[key] === "string" && detail.teacherFeedback[key].trim() && (
                <p key={key} className="mt-2 whitespace-pre-wrap"><strong>{label}</strong> {detail.teacherFeedback[key]}</p>
              ))}
            </section>
          ) : (
            <>
              <label className={`${PANEL_CLASSES} flex items-center justify-between font-extrabold`}>
                Band score
                <select className="px-3 py-2 rounded-xl border-2 border-[#e6e6ed]" value={band} onChange={(event) => setBand(event.target.value)}>
                  <option value="">Select band</option>
                  {BANDS.map((score) => <option key={score} value={score}>{score.toFixed(1)}</option>)}
                </select>
              </label>

              {rubric?.map(([key, label]) => (
                <label key={key} className={`${PANEL_CLASSES} block font-extrabold`}>
                  {label}
                  <textarea
                    rows={key === "generalFeedback" ? 3 : 2}
                    value={comments[key] ?? ""}
                    onChange={(event) => setComments({ ...comments, [key]: event.target.value })}
                    className="mt-2 w-full px-3 py-2 rounded-xl border-2 border-[#e6e6ed] font-normal focus:border-[#6366f1]"
                  />
                </label>
              ))}

              <p className="text-[#64748b]">Select a band and enter at least one feedback comment.</p>
              {error && <p role="alert" className="text-red-700">{error}</p>}
              <div className="flex justify-end gap-2">
                <PillButton variant="ghost" size="md" onClick={onClose} disabled={submitting}>Cancel</PillButton>
                <PillButton variant="green" size="md" type="submit" disabled={!payload || submitting}>
                  {submitting ? "Submitting…" : "Submit score"}
                </PillButton>
              </div>
            </>
          )}
        </form>
      </section>
    </div>
  );
}
