import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, ChevronDown, CloudUpload, Image as ImageIcon, X } from "lucide-react";
import { Spin, message } from "antd";
import { createAdminClozePassageAPI } from "@/services/apiCloze";
import { useAuth } from "@/context/authContext";
import API from "@/services/axios.custom";

const PASSAGE_DEFAULT =
  "The {{1}} of {{2}} has increased significantly in recent years. Many experts believe that {{3}} is the primary cause, while others argue that poor {{4}} plays a more important role.";
const DIFFICULTY_OPTIONS = [
  { value: 1, label: "Dễ" },
  { value: 2, label: "Vừa" },
  { value: 3, label: "Khó" },
];
const BLANK_IDS = ["blank-1", "blank-2", "blank-3", "blank-4"];

function AdminHeader({ topicName, onBack }) {
  return (
    <header className="mb-8 space-y-3">
      <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
        Admin · Cloze passage
      </span>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-bold text-[#6366f1] transition hover:text-[#4338ca]"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        <span>{topicName ?? "Quay lại"}</span>
      </button>
      <h1 className="font-heading text-2xl font-black tracking-tight text-[#1e1b4b] sm:text-3xl">
        Tạo cloze passage {topicName ? `cho ${topicName}` : ""}
      </h1>
      <p className="mt-2 text-sm text-[#64748b]">Điền đầy đủ thông tin bên dưới</p>
    </header>
  );
}

function SegmentedToggle({ value, onChange }) {
  return (
    <div className="flex w-fit flex-wrap gap-2" aria-label="Độ khó">
      {DIFFICULTY_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
            value === opt.value
              ? "bg-[#6366f1] text-white shadow-[0_2px_0_#4338ca]"
              : "bg-[#f1f5f9] text-[#64748b] hover:bg-[#e2e8f0]"
          }`}
        >
          <span>{opt.label}</span>
        </button>
      ))}
    </div>
  );
}

function BlankFormRow({ blank, submitted, vocabSeeds, onChange }) {
  const invalid = submitted && blank.answer.trim() === "";
  return (
    <article className="rounded-2xl border-2 border-[#e6e6ed] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="rounded-full bg-[#eef2ff] px-3 py-1 text-xs font-bold text-[#4338ca]">
          Vị trí {blank.id.split("-")[1]}
        </span>
        <div
          className="flex rounded-xl bg-[#f1f5f9] p-1"
          role="group"
          aria-label={`Mode for blank ${blank.id.split("-")[1]}`}
        >
          <button
            type="button"
            onClick={() => onChange({ mode: "text" })}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              blank.mode === "text"
                ? "bg-[#6366f1] text-white"
                : "text-[#64748b]"
            }`}
          >
            <span>Nhập tự do</span>
          </button>
          <button
            type="button"
            onClick={() => onChange({ mode: "seed" })}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              blank.mode === "seed"
                ? "bg-[#a855f7] text-white"
                : "text-[#64748b]"
            }`}
          >
            <span>Từ kho từ vựng</span>
          </button>
        </div>
      </div>
      <label className="mt-4 block">
        <span className="mb-2 block text-sm font-bold text-[#1e1b4b]">Đáp án:</span>
        {blank.mode === "text" ? (
          <input
            value={blank.answer}
            onChange={(e) => onChange({ answer: e.target.value })}
            placeholder="Nhập đáp án đúng..."
            className={`w-full rounded-xl border-2 px-3 py-2.5 text-sm outline-none transition placeholder:text-[#94a3b8] focus:border-[#6366f1] ${
              invalid ? "border-red-400" : "border-[#e6e6ed]"
            }`}
          />
        ) : (
          <div className="relative">
            <select
              value={blank.idVocabSeed ?? ""}
              onChange={(e) =>
                onChange({
                  idVocabSeed: e.target.value || null,
                  answer: vocabSeeds.find((s) => s.idSeed === e.target.value)?.word ?? "",
                })
              }
              className={`w-full appearance-none rounded-xl border-2 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#6366f1] ${
                invalid ? "border-red-400 text-[#94a3b8]" : "border-[#e6e6ed] text-[#1e1b4b]"
              }`}
            >
              <option value="">Chọn từ trong kho từ vựng</option>
              {vocabSeeds.map((s) => (
                <option key={s.idSeed} value={s.idSeed}>
                  {s.word}
                  {s.meaning ? ` — ${s.meaning}` : ""}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-3 text-[#64748b]"
              size={17}
              aria-hidden="true"
            />
          </div>
        )}
      </label>
      {invalid && (
        <p className="mt-2 text-sm font-semibold text-red-500">
          {blank.mode === "text" ? "Nhập đáp án" : "Vui lòng chọn từ trong kho từ vựng"}
        </p>
      )}
    </article>
  );
}

export default function AdminPassageCreate() {
  const { idTopic } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [topic, setTopic] = useState(null);
  const [vocabSeeds, setVocabSeeds] = useState([]);
  const [loadingMeta, setLoadingMeta] = useState(true);

  const [title, setTitle] = useState("");
  const [difficulty, setDifficulty] = useState(2); // Vừa
  const [passageText, setPassageText] = useState(PASSAGE_DEFAULT);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [blanks, setBlanks] = useState([
    { id: "blank-1", mode: "text", answer: "", idVocabSeed: null },
    { id: "blank-2", mode: "seed", answer: "", idVocabSeed: null },
    { id: "blank-3", mode: "text", answer: "unemployment", idVocabSeed: null },
    { id: "blank-4", mode: "seed", answer: "poverty", idVocabSeed: null },
  ]);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!user?.idUser) return;
    let cancelled = false;
    (async () => {
      try {
        // Load topic + vocab seeds for this topic
        const [topicsRes, seedsRes] = await Promise.all([
          API.get("/admin/topics").catch(() => ({ data: { data: [] } })),
          API.get(`/topic/${idTopic}/seeds/${user.idUser}`).catch(() => ({ data: { data: [] } })),
        ]);
        const topics = topicsRes?.data?.data ?? topicsRes?.data ?? [];
        const seeds = seedsRes?.data?.data ?? seedsRes?.data ?? [];
        if (cancelled) return;
        setTopic(topics.find((t) => t.idTopic === idTopic) ?? null);
        setVocabSeeds(Array.isArray(seeds) ? seeds : []);
      } catch {
        message.error("Không thể tải thông tin chủ đề");
      } finally {
        if (!cancelled) setLoadingMeta(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [idTopic, user?.idUser]);

  // Cleanup object URL when image replaced/removed
  useEffect(() => {
    if (!imageFile) {
      if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
      setImagePreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageFile]);

  const detectedCount = useMemo(
    () => (passageText.match(/\{\{\d+\}\}/g) ?? []).length,
    [passageText],
  );
  const hasPlaceholder = /\{\{\d+\}\}/.test(passageText);
  const hasValidBlank = blanks.some((b) => b.answer.trim().length > 0);
  const canSubmit =
    title.trim().length > 0 && imageFile && hasValidBlank && hasPlaceholder;

  const updateBlank = (id, patch) => {
    setBlanks((current) =>
      current.map((blank) => (blank.id === id ? { ...blank, ...patch } : blank)),
    );
  };

  const handleFile = (file) => {
    if (!file) return;
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"];
    if (!allowed.includes(file.type)) {
      message.error("Chỉ chấp nhận JPG, PNG, GIF, WebP");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      message.error("Ảnh tối đa 20MB");
      return;
    }
    setImageFile(file);
  };

  const handleBack = () => {
    navigate(`/admin/topics/${idTopic}`);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault?.();
    setSubmitted(true);
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      const blanksDto = blanks.map((b) =>
        b.mode === "seed"
          ? { position: parseInt(b.id.split("-")[1], 10), idVocabSeed: b.idVocabSeed }
          : { position: parseInt(b.id.split("-")[1], 10), correctAnswer: b.answer.trim() },
      );
      await createAdminClozePassageAPI({
        title: title.trim(),
        passageText,
        difficulty,
        idTopic,
        blanks: blanksDto,
        imageFile,
      });
      message.success("Đã tạo cloze passage");
      handleBack();
    } catch (err) {
      const msg =
        err?.response?.data?.message ?? err?.message ?? "Tạo passage thất bại";
      message.error(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingMeta) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fafafc] pb-28 text-[#1e1b4b]">
      <main className="mx-auto max-w-4xl px-4 pb-24 pt-8 sm:px-6">
        <AdminHeader topicName={topic?.nameTopic} onBack={handleBack} />
        <form onSubmit={handleSubmit} className="space-y-5">
          <section className="space-y-5 rounded-3xl border-2 border-[#e6e6ed] bg-white p-5 shadow-[0_4px_0_#e6e6ed] sm:p-6">
            <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
              Bước 1
            </span>
            <h2 className="font-heading text-xl font-black tracking-tight text-[#1e1b4b]">
              Thông tin cơ bản
            </h2>
            <label className="block">
              <span className="mb-2 block text-sm font-bold">
                Tiêu đề <span className="text-red-500">*</span>
              </span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="vd: Crime in the City"
                className={`w-full rounded-2xl border-2 px-4 py-3 text-sm outline-none transition placeholder:text-[#94a3b8] focus:border-[#6366f1] ${
                  submitted && !title.trim() ? "border-red-400" : "border-[#e6e6ed]"
                }`}
              />
              {submitted && !title.trim() && (
                <p className="mt-2 text-sm font-semibold text-red-500">
                  Vui lòng nhập tiêu đề
                </p>
              )}
            </label>
            <div>
              <span className="mb-2 block text-sm font-bold">Độ khó</span>
              <SegmentedToggle value={difficulty} onChange={setDifficulty} />
            </div>
          </section>

          <section className="space-y-5 rounded-3xl border-2 border-[#e6e6ed] bg-white p-5 shadow-[0_4px_0_#e6e6ed] sm:p-6">
            <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
              Bước 2
            </span>
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-heading text-xl font-black tracking-tight text-[#1e1b4b]">
                Ảnh minh họa <span className="text-red-500">*</span>
              </h2>
            </div>
            {!imageFile ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full rounded-2xl border-2 border-dashed border-[#c7d2fe] bg-[#eef2ff] p-8 text-center transition hover:bg-[#e0e7ff]"
              >
                <CloudUpload
                  className="mx-auto text-[#6366f1]"
                  size={40}
                  strokeWidth={1.7}
                  aria-hidden="true"
                />
                <span className="mt-3 block text-base font-black text-[#1e1b4b]">
                  Kéo thả ảnh hoặc click để chọn
                </span>
                <span className="mt-1 block text-sm text-[#64748b]">
                  PNG, JPG, GIF, WebP · tối đa 20MB
                </span>
              </button>
            ) : (
              <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-[#e6e6ed] bg-[#fafafc] p-5 sm:flex-row">
                {imagePreviewUrl ? (
                  <img
                    src={imagePreviewUrl}
                    alt="preview"
                    className="h-[150px] w-[200px] rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-[150px] w-[200px] items-center justify-center rounded-xl bg-gradient-to-br from-[#c7d2fe] via-[#818cf8] to-[#4338ca] text-white">
                    <ImageIcon size={42} strokeWidth={1.5} aria-hidden="true" />
                  </div>
                )}
                <div className="flex-1 text-center sm:text-left">
                  <p className="text-sm font-bold text-[#1e1b4b]">
                    {imageFile.name} · {(imageFile.size / 1024).toFixed(0)} KB
                  </p>
                  <p className="mt-1 text-sm text-[#64748b]">Ảnh minh họa đã sẵn sàng</p>
                </div>
                <button
                  type="button"
                  onClick={() => setImageFile(null)}
                  className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-bold text-red-500 transition hover:bg-red-50"
                >
                  <X size={16} aria-hidden="true" />
                  <span>Xoá</span>
                </button>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp"
              className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])}
            />
            {submitted && !imageFile && (
              <p className="text-sm font-semibold text-red-500">
                Vui lòng chọn ảnh minh họa
              </p>
            )}
          </section>

          <section className="space-y-5 rounded-3xl border-2 border-[#e6e6ed] bg-white p-5 shadow-[0_4px_0_#e6e6ed] sm:p-6">
            <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
              Bước 3
            </span>
            <h2 className="font-heading text-xl font-black tracking-tight text-[#1e1b4b]">
              Nội dung passage
            </h2>
            <label className="block">
              <span className="mb-2 block text-sm font-bold">
                Passage text <span className="text-red-500">*</span>
              </span>
              <textarea
                rows={6}
                value={passageText}
                onChange={(e) => setPassageText(e.target.value)}
                className="w-full resize-y rounded-2xl border-2 border-[#e6e6ed] px-4 py-3 font-mono text-sm leading-6 outline-none transition focus:border-[#6366f1]"
              />
            </label>
            {!hasPlaceholder && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-700">
                Cần ít nhất 1 ô khuyết (ví dụ: {"{{1}}"}) trong nội dung đoạn văn
              </p>
            )}
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black">Blanks ({detectedCount})</h3>
              <span className="rounded-md bg-[#eef2ff] px-2 py-0.5 text-xs font-black text-[#4338ca]">
                {detectedCount}
              </span>
            </div>
            <div className="space-y-3">
              {BLANK_IDS.map((bid) => (
                <BlankFormRow
                  key={bid}
                  blank={blanks.find((b) => b.id === bid)}
                  submitted={submitted}
                  vocabSeeds={vocabSeeds}
                  onChange={(patch) => updateBlank(bid, patch)}
                />
              ))}
            </div>
          </section>
        </form>
      </main>
      <footer className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-4 border-t-2 border-[#e6e6ed] bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
        <button
          type="button"
          onClick={handleBack}
          className="rounded-xl border-2 border-[#e6e6ed] px-4 py-2.5 text-sm font-bold text-[#64748b] transition hover:bg-[#f8fafc]"
        >
          <span>Huỷ</span>
        </button>
        <div className="group relative">
          {!canSubmit && (
            <span className="pointer-events-none absolute bottom-full right-0 mb-3 hidden w-72 rounded-xl bg-[#1e1b4b] p-3 text-xs font-semibold leading-5 text-white group-hover:block">
              Vui lòng điền đầy đủ: tiêu đề, ảnh và ít nhất 1 blank hợp lệ
            </span>
          )}
          <button
            type="button"
            disabled={!canSubmit || submitting}
            onClick={handleSubmit}
            className="inline-flex items-center gap-2 rounded-xl bg-[#6366f1] px-5 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_#4338ca] transition hover:bg-[#4f46e5] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Check size={17} aria-hidden="true" />
            <span>{submitting ? "Đang tạo..." : "Tạo passage"}</span>
          </button>
        </div>
      </footer>
    </div>
  );
}