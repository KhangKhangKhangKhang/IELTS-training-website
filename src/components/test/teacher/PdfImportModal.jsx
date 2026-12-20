import React, { useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { message } from "antd";
import {
  FileText,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Pencil,
  Save,
  Trash2,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import { useAuth } from "@/context/authContext";
import {
  extractPdfExamAPI,
  updatePdfExamSessionAPI,
  savePdfExamSessionAPI,
  deletePdfExamSessionAPI,
} from "@/services/apiPdfExam";
import AppModal from "@/components/shared/AppModal";
import PdfExtractedPreview from "./PdfExtractedPreview";

const TEST_TYPE_OPTIONS = [
  { value: "READING", label: "Reading" },
  { value: "LISTENING", label: "Listening" },
  { value: "WRITING", label: "Writing" },
  { value: "SPEAKING", label: "Speaking" },
];

const LEVEL_OPTIONS = [
  { value: "Low", label: "Cơ bản (Low)" },
  { value: "Mid", label: "Trung cấp (Mid)" },
  { value: "High", label: "Cao cấp (High)" },
  { value: "Great", label: "Nâng cao (Great)" },
];

const PdfImportModal = ({ visible, onClose, testType, exam }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const fileInputRef = useRef(null);

  const [currentStep, setCurrentStep] = useState(0); // 0: upload, 1: review
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingEdits, setSavingEdits] = useState(false);
  const [file, setFile] = useState(null);
  const [selectedTestType, setSelectedTestType] = useState(testType || "READING");
  const [selectedLevel, setSelectedLevel] = useState(exam?.level || "Mid");
  const [title, setTitle] = useState(exam?.title || "");
  const [idSession, setIdSession] = useState(null);
  const [confidence, setConfidence] = useState(0);
  const [warnings, setWarnings] = useState([]);
  const [status, setStatus] = useState("");
  const [editData, setEditData] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [hasUnsavedEdits, setHasUnsavedEdits] = useState(false);

  const resetState = () => {
    setCurrentStep(0);
    setUploading(false);
    setSaving(false);
    setSavingEdits(false);
    setFile(null);
    setIdSession(null);
    setConfidence(0);
    setWarnings([]);
    setStatus("");
    setEditData(null);
    setIsEditing(false);
    setHasUnsavedEdits(false);
  };

  const handleClose = () => {
    resetState();
    onClose?.();
  };

  const handleFileSelected = (selected) => {
    if (!selected) return;
    if (selected.type !== "application/pdf" && !selected.name?.toLowerCase().endsWith(".pdf")) {
      message.error("Chỉ chấp nhận tệp định dạng PDF!");
      return;
    }
    if (selected.size > 20 * 1024 * 1024) {
      message.error("Tệp PDF phải nhỏ hơn 20MB!");
      return;
    }
    setFile(selected);
  };

  const handleExtract = async () => {
    if (!file) {
      message.warning("Vui lòng chọn tệp PDF trước!");
      return;
    }

    try {
      setUploading(true);
      const result = await extractPdfExamAPI({
        file,
        testType: selectedTestType,
        title: title || undefined,
        level: selectedLevel || undefined,
      });

      setIdSession(result.idSession);
      setConfidence(result.confidence || 0);
      setWarnings(result.warnings || []);
      setStatus(result.status || "READY_FOR_REVIEW");
      setEditData(result.rawData);
      setHasUnsavedEdits(false);
      setIsEditing(false);
      setCurrentStep(1);
      message.success("Trích xuất đề thi từ PDF thành công!");
    } catch (error) {
      console.error("Extract error:", error);
      message.error(error?.response?.data?.message || "Trích xuất PDF thất bại!");
    } finally {
      setUploading(false);
    }
  };

  const handleSaveSession = async () => {
    if (!idSession) return;
    try {
      setSavingEdits(true);
      await updatePdfExamSessionAPI(idSession, {
        data: editData,
        status: "REVIEWED",
      });
      setStatus("REVIEWED");
      setHasUnsavedEdits(false);
      setIsEditing(false);
      message.success("Đã cập nhật nội dung chỉnh sửa!");
    } catch (error) {
      console.error("Save session error:", error);
      message.error("Lưu chỉnh sửa thất bại!");
    } finally {
      setSavingEdits(false);
    }
  };

  const handleSaveToDb = async () => {
    if (!idSession) return;
    if (!user?.idUser) {
      message.error("Không tìm thấy thông tin tài khoản. Vui lòng đăng nhập lại.");
      return;
    }

    try {
      setSaving(true);
      // Persist any quick inline edits into the session before creating the Test in DB
      if (hasUnsavedEdits && editData) {
        await updatePdfExamSessionAPI(idSession, {
          data: editData,
          status: "REVIEWED",
        });
      }
      const result = await savePdfExamSessionAPI(idSession, user.idUser);
      message.success("Đã tạo đề thi thành công! Đang mở trình chỉnh sửa đề...");

      const basePath = location.pathname.startsWith("/admin") ? "/admin" : "/teacher";
      navigate(`${basePath}/testManager/testEdit/${result.idTest}`);
      handleClose();
    } catch (error) {
      console.error("Save to DB error:", error);
      message.error(error?.response?.data?.message || "Lưu đề thi vào hệ thống thất bại!");
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = async () => {
    if (!idSession) {
      handleClose();
      return;
    }
    try {
      await deletePdfExamSessionAPI(idSession);
      message.info("Đã hủy phiên nhập đề PDF");
    } catch (error) {
      console.error("Discard error:", error);
    } finally {
      handleClose();
    }
  };

  const confidencePercent = Math.round((confidence || 0) * 100);
  const confidenceBadgeClass =
    confidence >= 0.8
      ? "bg-[#d1fae5] text-[#047857] border-[#a7f3d0]"
      : confidence >= 0.6
        ? "bg-[#fef3c7] text-[#b45309] border-[#fde68a]"
        : "bg-[#fee2e2] text-[#b91c1c] border-[#fecaca]";

  return (
    <AppModal
      open={visible}
      onClose={uploading || saving ? undefined : handleClose}
      title="Nhập đề thi từ PDF (AI OCR)"
      subtitle="Hỗ trợ cả PDF văn bản và PDF scan ảnh · Xem trước trực quan trước khi lưu"
      icon="📄"
      tone="indigo"
      size="2xl"
      closeOnBackdrop={!uploading && !saving}
    >
      {/* 2-step indicator */}
      <div className="flex items-center gap-3 mb-5">
        {[
          { num: 1, label: "Tải tệp PDF & Cấu hình" },
          { num: 2, label: "Xem trước & Lưu đề thi" },
        ].map((step, idx) => {
          const active = currentStep === idx;
          const done = currentStep > idx;
          return (
            <React.Fragment key={step.num}>
              <div
                className={`flex items-center gap-2 px-3 py-1.5 rounded-2xl border-2 text-xs font-extrabold transition ${
                  active
                    ? "bg-[#eef2ff] border-[#6366f1] text-[#4338ca]"
                    : done
                      ? "bg-[#d1fae5] border-[#10b981] text-[#047857]"
                      : "bg-[#f8fafc] border-[#e6e6ed] text-[#94a3b8]"
                }`}
              >
                <span
                  className={`h-5 w-5 rounded-full flex items-center justify-center text-[11px] font-black ${
                    active
                      ? "bg-[#6366f1] text-white"
                      : done
                        ? "bg-[#10b981] text-white"
                        : "bg-[#e2e8f0] text-[#64748b]"
                  }`}
                >
                  {done ? "✓" : step.num}
                </span>
                <span>{step.label}</span>
              </div>
              {idx === 0 && <div className="flex-1 h-0.5 bg-[#e6e6ed] rounded-full" />}
            </React.Fragment>
          );
        })}
      </div>

      {currentStep === 0 ? (
        <div className="space-y-4">
          {/* Dropzone */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => !uploading && fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && !uploading) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (!uploading) handleFileSelected(e.dataTransfer.files?.[0]);
            }}
            className={`rounded-3xl border-2 border-dashed p-7 text-center transition cursor-pointer ${
              file
                ? "border-[#10b981] bg-[#f0fdf4]/70"
                : "border-[#c7d2fe] bg-[#eef2ff]/40 hover:border-[#6366f1] hover:bg-[#eef2ff]/70"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />
            <div className="mx-auto mb-3 h-12 w-12 rounded-2xl bg-white border-2 border-[#e6e6ed] shadow-sm flex items-center justify-center text-[#6366f1]">
              {file ? <CheckCircle2 className="h-6 w-6 text-[#10b981]" /> : <Upload className="h-6 w-6" />}
            </div>
            {file ? (
              <div>
                <div className="font-extrabold text-sm text-[#1e1b4b] flex items-center justify-center gap-1.5">
                  <FileText className="h-4 w-4 text-[#10b981]" />
                  {file.name}
                </div>
                <div className="text-xs text-[#64748b] mt-1">
                  {(file.size / 1024 / 1024).toFixed(2)} MB · Bấm để chọn tệp khác
                </div>
              </div>
            ) : (
              <div>
                <div className="font-extrabold text-sm text-[#1e1b4b]">
                  Bấm để chọn hoặc kéo thả tệp PDF đề thi vào đây
                </div>
                <div className="text-xs text-[#64748b] mt-1">
                  Định dạng .PDF · Tối đa 20MB · Tự động OCR nếu là PDF scan ảnh
                </div>
              </div>
            )}
          </div>

          {/* Metadata form */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#64748b] mb-1.5">
                Kỹ năng đề thi
              </label>
              <select
                value={selectedTestType}
                onChange={(e) => setSelectedTestType(e.target.value)}
                disabled={uploading}
                className="w-full rounded-2xl border-2 border-[#e6e6ed] bg-white px-3.5 py-2.5 text-sm font-bold text-[#1e1b4b] outline-none focus:border-[#6366f1]"
              >
                {TEST_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-[#64748b] mb-1.5">
                Độ khó
              </label>
              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                disabled={uploading}
                className="w-full rounded-2xl border-2 border-[#e6e6ed] bg-white px-3.5 py-2.5 text-sm font-bold text-[#1e1b4b] outline-none focus:border-[#6366f1]"
              >
                {LEVEL_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-[#64748b] mb-1.5">
              Tiêu đề đề thi (tùy chọn)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={uploading}
              placeholder="Để trống nếu muốn AI tự lấy tiêu đề từ PDF..."
              className="w-full rounded-2xl border-2 border-[#e6e6ed] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#1e1b4b] outline-none focus:border-[#6366f1]"
            />
          </div>

          <button
            type="button"
            onClick={handleExtract}
            disabled={!file || uploading}
            className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-2xl bg-[#6366f1] text-white font-extrabold uppercase tracking-wide text-sm shadow-[0_4px_0_#4338ca] hover:brightness-110 active:translate-y-[2px] transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang trích xuất nội dung PDF bằng AI...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Trích xuất đề thi
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Confidence + quick edit toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-3 py-1 rounded-xl border text-xs font-extrabold ${confidenceBadgeClass}`}>
                Độ tin cậy AI: {confidencePercent}%
              </span>
              <span className="px-3 py-1 rounded-xl bg-[#f1f5f9] text-[#475569] text-xs font-bold">
                {status === "REVIEWED" ? "✓ Đã rà soát" : "Sẵn sàng xem trước"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {isEditing && hasUnsavedEdits && (
                <button
                  type="button"
                  onClick={handleSaveSession}
                  disabled={savingEdits}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#10b981] text-white text-xs font-extrabold shadow-[0_2px_0_#047857] hover:brightness-105 transition disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingEdits ? "Đang lưu..." : "Lưu sửa nhanh"}
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsEditing((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold transition ${
                  isEditing
                    ? "bg-[#eef2ff] border-[#6366f1] text-[#4338ca]"
                    : "bg-white border-[#e6e6ed] text-[#475569] hover:border-[#6366f1]"
                }`}
              >
                <Pencil className="h-3.5 w-3.5" />
                {isEditing ? "Xong sửa nhanh" : "Sửa nhanh câu hỏi / đáp án"}
              </button>
            </div>
          </div>

          {warnings && warnings.length > 0 && (
            <div className="rounded-2xl border-2 border-[#fcd34d] bg-[#fffbeb] p-3.5 text-xs text-[#92400e]">
              <div className="font-extrabold flex items-center gap-1.5 mb-1">
                <AlertTriangle className="h-4 w-4 text-[#f59e0b]" />
                Lưu ý từ bộ trích xuất
              </div>
              <ul className="list-disc pl-5 space-y-0.5 font-medium">
                {warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Human-readable non-tech preview */}
          <PdfExtractedPreview
            data={editData}
            editable={isEditing}
            onChange={(next) => {
              setEditData(next);
              setHasUnsavedEdits(true);
            }}
          />

          {/* Actions */}
          <div className="pt-2 border-t-2 border-[#e6e6ed] flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => setCurrentStep(0)}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white border-2 border-[#e6e6ed] text-xs font-extrabold text-[#64748b] hover:border-[#cbd5e1] transition disabled:opacity-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Chọn PDF khác
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDiscard}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-rose-50 border-2 border-rose-200 text-xs font-extrabold text-rose-600 hover:bg-rose-100 transition disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleSaveToDb}
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#6366f1] text-white text-xs font-extrabold uppercase tracking-wide shadow-[0_4px_0_#4338ca] hover:brightness-110 active:translate-y-[2px] transition disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang lưu đề...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Lưu thành đề thi & Mở chỉnh sửa
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppModal>
  );
};

export default PdfImportModal;
