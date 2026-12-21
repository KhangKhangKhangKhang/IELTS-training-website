import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, ChevronDown, FileImage, ImagePlus, Trash2 } from "lucide-react";
import { Spin, message } from "antd";
import { getAdminClozePassageDetailAPI, updateAdminClozePassageAPI } from "@/services/apiCloze";
import { useAuth } from "@/context/authContext";
import API from "@/services/axios.custom";

const DIFFICULTY_OPTIONS = [
  { value: 1, label: "Dễ" },
  { value: 2, label: "Trung bình" },
  { value: 3, label: "Khó" },
];
const ALLOWED = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"];

function FieldLabel({ children, required = false }) {
  return (
    <span className="mb-2 block text-sm font-extrabold text-[#1e1b4b]">
      <span>{children}</span>
      {required && <span className="ml-1 text-[#ef4444]">*</span>}
    </span>
  );
}

const cardClass =
  "bg-white border-2 border-[#e6e6ed] rounded-3xl shadow-[0_4px_0_#e6e6ed] p-6 space-y-5";
const inputClass =
  "w-full rounded-2xl border-2 border-[#e6e6ed] bg-white px-4 py-3 text-sm font-semibold text-[#1e1b4b] outline-none transition focus:border-[#6366f1] focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)]";

function BlankFormRow({ blank, onChange }) {
  return (
    <article className="rounded-2xl border-2 border-[#e6e6ed] bg-[#fafafc] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-black text-[#1e1b4b]">{blank.label}</h3>
        <div
          className="flex rounded-xl bg-[#f1f1f6] p-1"
          aria-label={`${blank.label} mode`}
        >
          {["text", "seed"].map((kind) => (
            <button
              key={kind}
              type="button"
              onClick={() =>
                onChange({
                  ...blank,
                  kind,
                  // Switching kind clears incompatible fields.
                  idVocabSeed: kind === "seed" ? blank.idVocabSeed ?? "" : "",
                  correctAnswer: kind === "text" ? blank.correctAnswer ?? "" : "",
                })
              }
              className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                blank.kind === kind
                  ? "bg-white text-[#4338ca] shadow-sm"
                  : "text-[#64748b] hover:text-[#1e1b4b]"
              }`}
            >
              {kind === "seed" ? "Từ kho từ vựng" : "Nhập tự do"}
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_1.15fr]">
        {blank.kind === "text" ? (
          <label>
            <FieldLabel required>Đáp án</FieldLabel>
            <input
              aria-label={`${blank.label} answer`}
              value={blank.correctAnswer}
              onChange={(e) => onChange({ ...blank, correctAnswer: e.target.value })}
              className={inputClass}
            />
          </label>
        ) : (
          <label>
            <FieldLabel required>Từ vựng trong kho</FieldLabel>
            <select
              aria-label={`${blank.label} vocab seed`}
              value={blank.idVocabSeed ?? ""}
              onChange={(e) => onChange({ ...blank, idVocabSeed: e.target.value })}
              className={`${inputClass} appearance-none pr-10`}
            >
              <option value="">— Chọn từ vựng —</option>
              {(blank.vocabOptions ?? []).map((s) => (
                <option key={s.idSeed} value={s.idSeed}>
                  {s.word}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          <FieldLabel>Vị trí trong bài (placeholder)</FieldLabel>
          <div className="relative">
            <input
              aria-label={`${blank.label} position`}
              value={blank.position}
              onChange={(e) => onChange({ ...blank, position: e.target.value })}
              className={`${inputClass} appearance-none pr-10`}
            />
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-[#64748b]"
            />
          </div>
        </label>
      </div>
    </article>
  );
}

function LoadingSkeleton() {
  return (
    <main className="min-h-screen bg-[#fafafc] px-4 pb-24 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6 pt-10">
        <div className="h-20 w-2/3 animate-pulse rounded-3xl bg-[#e6e6ed]/60" />
        <div className="h-48 animate-pulse rounded-3xl bg-[#e6e6ed]/60" />
        <div className="h-[30rem] animate-pulse rounded-3xl bg-[#e6e6ed]/60" />
      </div>
    </main>
  );
}

export default function AdminPassageEdit() {
  const { idTopic, idPassage } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [topicName, setTopicName] = useState("");
  const [title, setTitle] = useState("");
  const [difficulty, setDifficulty] = useState(1);
  const [text, setText] = useState("");
  const [blanks, setBlanks] = useState([]);
  const [vocabSeeds, setVocabSeeds] = useState([]);
  const [existingImageUrl, setExistingImageUrl] = useState(null);
  const [newImageFile, setNewImageFile] = useState(null);
  const [newImagePreview, setNewImagePreview] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!user?.idUser) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await getAdminClozePassageDetailAPI(idPassage);
        const passage = res?.data ?? res;
        if (cancelled || !passage) return;

        const topicsRes = await API.get("/admin/topics").catch(() => ({ data: { data: [] } }));
        const seedsRes = await API.get(`/topic/${idTopic}/seeds/${user.idUser}`).catch(() => ({ data: { data: [] } }));
        const topics = topicsRes?.data?.data ?? topicsRes?.data ?? [];
        const seeds = seedsRes?.data?.data ?? seedsRes?.data ?? [];

        if (cancelled) return;
        setTopicName(topics.find((t) => t.idTopic === idTopic)?.nameTopic ?? "");
        setVocabSeeds(Array.isArray(seeds) ? seeds : []);
        setTitle(passage.title ?? "");
        setDifficulty(passage.difficulty ?? 1);
        setText(passage.passageText ?? "");
        setExistingImageUrl(passage.imageUrl ?? null);
        const dbBlanks = (passage.blanks ?? []).slice().sort(
          (a, b) => a.position - b.position,
        );
        setBlanks(
          dbBlanks.map((b, idx) => ({
            id: b.idClozeBlank,
            label: `Blank ${idx + 1}`,
            kind: b.idVocabSeed ? "seed" : "text",
            idVocabSeed: b.idVocabSeed ?? "",
            correctAnswer: b.correctAnswer ?? "",
            position: String(b.position),
            vocabOptions: Array.isArray(seeds) ? seeds : [],
          })),
        );
      } catch {
        message.error("Không thể tải passage");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [idPassage, idTopic, user?.idUser]);

  // Cleanup preview URL
  useEffect(() => {
    if (!newImageFile) {
      if (newImagePreview) URL.revokeObjectURL(newImagePreview);
      setNewImagePreview(null);
      return;
    }
    const url = URL.createObjectURL(newImageFile);
    setNewImagePreview(url);
    return () => URL.revokeObjectURL(url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newImageFile]);

  const markChanged = () => setDirty(true);

  const updateBlank = (next) => {
    setBlanks((current) => current.map((b) => (b.id === next.id ? next : b)));
    markChanged();
  };

  const handleFile = (file) => {
    if (!file) return;
    if (!ALLOWED.includes(file.type)) {
      message.error("Chỉ chấp nhận JPG, PNG, GIF, WebP");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      message.error("Ảnh tối đa 20MB");
      return;
    }
    setNewImageFile(file);
    markChanged();
  };

  const handleBack = () => {
    navigate(`/admin/topics/${idTopic}`);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const blanksDto = blanks.map((b) => ({
        position: parseInt(b.position, 10),
        ...(b.kind === "seed"
          ? { idVocabSeed: b.idVocabSeed }
          : { correctAnswer: b.correctAnswer }),
      }),
      );
      await updateAdminClozePassageAPI(idPassage, {
        title,
        passageText: text,
        difficulty,
        idTopic,
        blanks: blanksDto,
        imageFile: newImageFile ?? undefined,
      });
      message.success("Đã lưu thay đổi");
      setDirty(false);
      handleBack();
    } catch (err) {
      const msg =
        err?.response?.data?.message ?? err?.message ?? "Lưu thất bại";
      message.error(Array.isArray(msg) ? msg.join(", ") : msg);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSkeleton />;

  return (
    <main className="min-h-screen bg-[#fafafc] px-4 pb-24 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-6 pt-8 sm:pt-10">
        <header className="space-y-3">
          <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
            Admin · Cloze passage
          </span>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-2 text-sm font-extrabold text-[#64748b] transition hover:text-[#4338ca]"
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
              <span>{topicName || "Quay lại"}</span>
            </button>
            {dirty && (
              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-700">
                Chưa lưu thay đổi
              </span>
            )}
          </div>
          <div>
            <h1 className="font-heading text-2xl font-black tracking-tight text-[#1e1b4b] sm:text-3xl">
              Chỉnh sửa passage
            </h1>
            <p className="mt-1 text-sm font-medium text-[#64748b]">{title}</p>
          </div>
        </header>

        <form
          onSubmit={(e) => e.preventDefault()}
          className="space-y-6"
        >
          <section className={cardClass} aria-labelledby="basic-heading">
            <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
              Bước 1
            </span>
            <h2
              id="basic-heading"
              className="font-heading mt-2 text-lg font-black tracking-tight text-[#1e1b4b]"
            >
              Thông tin cơ bản
            </h2>
            <label>
              <FieldLabel required>Tên passage</FieldLabel>
              <input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  markChanged();
                }}
                className={inputClass}
              />
            </label>
            <div>
              <FieldLabel>Độ khó</FieldLabel>
              <div
                className="inline-flex rounded-2xl border-2 border-[#e6e6ed] bg-[#f1f1f6] p-1"
                role="group"
                aria-label="Độ khó"
              >
                {DIFFICULTY_OPTIONS.map((opt) => (
                  <button
                    type="button"
                    key={opt.value}
                    onClick={() => {
                      setDifficulty(opt.value);
                      markChanged();
                    }}
                    className={`rounded-xl px-4 py-2 text-sm font-extrabold transition ${
                      difficulty === opt.value
                        ? "bg-[#6366f1] text-white shadow-[0_2px_0_#4338ca]"
                        : "text-[#64748b] hover:text-[#1e1b4b]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className={cardClass} aria-labelledby="image-heading">
            <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
              Bước 2
            </span>
            <div>
              <h2
                id="image-heading"
                className="font-heading mt-2 text-lg font-black tracking-tight text-[#1e1b4b]"
              >
                Ảnh minh họa
              </h2>
              <p className="mt-1 text-sm text-[#64748b]">
                Hình ảnh đang được sử dụng trong passage.
              </p>
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div
                className="flex h-[150px] w-[200px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-[#6366f1]/20 to-[#a855f7]/20"
                aria-label="Xem trước ảnh minh họa"
              >
                {newImagePreview ? (
                  <img
                    src={newImagePreview}
                    alt="new preview"
                    className="h-full w-full object-cover"
                  />
                ) : existingImageUrl ? (
                  <img
                    src={existingImageUrl}
                    alt="current"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <FileImage size={42} className="text-[#94a3b8]" />
                )}
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm font-medium text-[#64748b]">
                    {newImageFile
                      ? `${newImageFile.name} · ${(newImageFile.size / 1024).toFixed(0)} KB`
                      : existingImageUrl
                        ? "Ảnh hiện tại"
                        : "Chưa có ảnh"}
                  </span>
                  {newImageFile && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewImageFile(null);
                        markChanged();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-extrabold text-[#ef4444] transition hover:bg-red-50"
                    >
                      <Trash2 aria-hidden="true" className="size-3.5" />
                      <span>Xoá</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl border-2 border-[#e6e6ed] bg-white px-3 py-1.5 text-xs font-extrabold text-[#4338ca] transition hover:border-[#6366f1]"
                  >
                    Đổi ảnh
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/gif,image/webp"
                    className="sr-only"
                    onChange={(e) => handleFile(e.target.files?.[0])}
                  />
                </div>
                <p className="text-xs font-medium text-[#94a3b8]">
                  PNG, JPG, GIF, WebP · tối đa 20MB
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 text-xs font-extrabold text-[#6366f1] hover:text-[#4338ca]"
            >
              <ImagePlus aria-hidden="true" className="size-4" />
              <span>Đổi ảnh minh họa</span>
            </button>
          </section>

          <section className={cardClass} aria-labelledby="content-heading">
            <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
              Bước 3
            </span>
            <div>
              <h2
                id="content-heading"
                className="font-heading mt-2 text-lg font-black tracking-tight text-[#1e1b4b]"
              >
                Nội dung passage
              </h2>
              <p className="mt-1 text-sm text-[#64748b]">
                Đặt nội dung và các ô trống cho bài tập.
              </p>
            </div>
            <label>
              <FieldLabel required>Đoạn văn</FieldLabel>
              <textarea
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  markChanged();
                }}
                rows={7}
                className={`${inputClass} resize-y leading-relaxed`}
              />
            </label>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-black text-[#1e1b4b]">Các ô trống</h3>
                <span className="rounded-full bg-[#eef2ff] px-2.5 py-1 text-xs font-extrabold text-[#4338ca]">
                  {blanks.length} blanks
                </span>
              </div>
              {blanks.map((blank) => (
                <BlankFormRow key={blank.id} blank={blank} onChange={updateBlank} />
              ))}
              {blanks.length === 0 && (
                <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">
                  Passage chưa có ô khuyết nào. Chỉnh sửa đoạn văn để thêm ký hiệu ô khuyết (ví dụ: {"{{1}}"}).
                </p>
              )}
              {vocabSeeds.length === 0 && (
                <p className="text-xs text-amber-700">
                  ⚠ Chưa có từ vựng nào trong chủ đề này. Hãy thêm từ trước nếu muốn chọn từ kho từ vựng.
                </p>
              )}
            </div>
          </section>
        </form>
      </div>

      <footer className="sticky bottom-0 z-10 mt-8 border-t-2 border-[#e6e6ed] bg-[#fafafc]/95 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleBack}
            className="rounded-2xl px-4 py-2.5 text-sm font-extrabold text-[#64748b] transition hover:bg-white hover:text-[#1e1b4b]"
          >
            Huỷ
          </button>
          <button
            type="button"
            disabled={saving || !dirty}
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#6366f1] px-5 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#4338ca] transition hover:brightness-110 active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Check aria-hidden="true" className="size-4" />
            <span>{saving ? "Đang lưu..." : "Lưu thay đổi"}</span>
          </button>
        </div>
      </footer>
    </main>
  );
}