import React, { useMemo, useEffect } from "react";
import { Form, Input, Select, Upload, Button, Tag } from "antd";
import { UploadOutlined } from "@ant-design/icons";

const { TextArea } = Input;

const DIFFICULTY_OPTIONS = [
  { value: 1, label: "Dễ (Easy)" },
  { value: 2, label: "Vừa (Medium)" },
  { value: 3, label: "Khó (Hard)" },
];

// Match {{1}}, {{2}}, etc. (positive integer). Whitespace inside braces allowed.
const PLACEHOLDER_RE = /\{\{\s*(\d+)\s*\}\}/g;

const findContext = (text, position) => {
  const re = new RegExp(`\\{\\{\\s*${position}\\s*\\}\\}`);
  const m = text.match(re);
  if (!m) return "";
  const idx = m.index ?? 0;
  const start = Math.max(0, idx - 12);
  const end = Math.min(text.length, idx + m[0].length + 12);
  let snippet = text.slice(start, end);
  if (start > 0) snippet = "…" + snippet;
  if (end < text.length) snippet = snippet + "…";
  return snippet;
};

const defaultBlank = (position) => ({ position, correctAnswer: "" });

/**
 * Shared passage form fields. Caller owns state; this just binds inputs.
 *
 * UX model: the teacher types the passage text with `{{1}}`, `{{2}}`, ... placeholders
 * (just like a student would see during the test). For each unique placeholder
 * the component auto-renders an inline text answer input.
 *
 * Blank shape (owned by caller): { position: number, correctAnswer: string }
 *
 * On submit, caller maps blanks to DTO: [{ position, correctAnswer }, ...]
 */
const PassageFormFields = ({
  title, setTitle,
  passageText, setPassageText,
  difficulty, setDifficulty,
  idTopic, setIdTopic,
  topics,
  blanks, setBlanks,
  imageFile, setImageFile,
  imageUrl, setImageUrl,
  imageRemoved, setImageRemoved,
  initialImageUrl,
}) => {
  // Local object URL preview for selected file
  const filePreview = useMemo(() => {
    if (!imageFile) return null;
    try {
      return URL.createObjectURL(imageFile);
    } catch {
      return null;
    }
  }, [imageFile]);

  // Clean up object URL when component unmounts or file changes
  useEffect(() => {
    return () => {
      if (filePreview) URL.revokeObjectURL(filePreview);
    };
  }, [filePreview]);

  // Extract unique positions from passageText, sorted ascending.
  const positions = useMemo(() => {
    const seen = new Set();
    let m;
    PLACEHOLDER_RE.lastIndex = 0;
    while ((m = PLACEHOLDER_RE.exec(passageText)) !== null) {
      const n = parseInt(m[1], 10);
      if (Number.isFinite(n) && n >= 1) seen.add(n);
    }
    return [...seen].sort((a, b) => a - b);
  }, [passageText]);

  // Sync the blanks array with detected positions so the submit-time payload
  // has an entry for every {{N}} in the text. Existing typed answers are
  // preserved (matched by position).
  useEffect(() => {
    const byPosition = new Map(blanks.map((b) => [b.position, b]));
    const next = positions.map((p) => byPosition.get(p) ?? defaultBlank(p));
    const sameLength = next.length === blanks.length;
    const sameOrder = next.every(
      (b, i) => blanks[i] && blanks[i].position === b.position,
    );
    if (!(sameLength && sameOrder)) setBlanks(next);
  }, [positions, blanks, setBlanks]);

  const updateBlank = (position, patch) => {
    setBlanks((current) => {
      const exists = current.some((b) => b.position === position);
      if (exists) {
        return current.map((b) =>
          b.position === position ? { ...b, ...patch } : b,
        );
      }
      return [...current, { ...defaultBlank(position), ...patch }];
    });
  };

  return (
    <>
      <Form.Item label="Tiêu đề bài đọc (Title)" required>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          placeholder="Ví dụ: Crime in the City"
          className="rounded-xl"
        />
      </Form.Item>

      <Form.Item
        label={
          <div className="flex items-center justify-between w-full">
            <span>Nội dung bài đọc (Passage text)</span>
            <Button
              size="small"
              type="link"
              onClick={() => {
                const nextPos = positions.length > 0 ? Math.max(...positions) + 1 : 1;
                setPassageText((prev) => `${prev} {{${nextPos}}} `);
              }}
              className="text-indigo-600 font-bold p-0 text-xs"
            >
              + Chèn nhanh ô khuyết ({positions.length > 0 ? Math.max(...positions) + 1 : 1})
            </Button>
          </div>
        }
        required
        extra={
          <span className="text-xs text-[#64748b]">
            Vị trí ô khuyết được đánh dấu bằng ký hiệu{" "}
            <code className="px-1.5 py-0.5 bg-indigo-50 text-indigo-700 font-mono rounded">
              {"{{1}}"}
            </code>
            ,{" "}
            <code className="px-1.5 py-0.5 bg-indigo-50 text-indigo-700 font-mono rounded">
              {"{{2}}"}
            </code>{" "}
            — khi học viên làm bài sẽ hiển thị dưới dạng ô điền từ{" "}
            <strong className="text-slate-800">(1) [ ________ ]</strong>.
          </span>
        }
      >
        <TextArea
          value={passageText}
          onChange={(e) => setPassageText(e.target.value)}
          rows={7}
          placeholder="The {{1}} of {{2}} has increased significantly…"
          className="rounded-xl font-body"
        />
      </Form.Item>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
        <Form.Item label="Mức độ khó (Difficulty)">
          <Select
            value={difficulty}
            onChange={setDifficulty}
            options={DIFFICULTY_OPTIONS}
            className="rounded-xl"
          />
        </Form.Item>

        <Form.Item label="Chủ đề (Topic)">
          <Select
            allowClear
            value={idTopic}
            onChange={setIdTopic}
            options={topics.map((t) => ({ label: t.nameTopic, value: t.idTopic }))}
            placeholder="Chọn chủ đề bài đọc (tùy chọn)"
            className="rounded-xl"
          />
        </Form.Item>
      </div>

      <Form.Item label="Ảnh minh họa (Cover image)">
        <div className="space-y-3">
          {/* Active Image Preview */}
          {filePreview ? (
            <div className="flex items-center gap-3 p-2 bg-slate-50 border border-indigo-200 rounded-xl">
              <img
                src={filePreview}
                alt="File preview"
                className="w-20 h-16 rounded-lg object-cover border border-indigo-300"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-700 truncate">
                  {imageFile.name}
                </p>
                <p className="text-[11px] text-slate-500">
                  {Math.round(imageFile.size / 1024)} KB · Sẵn sàng tải lên
                </p>
              </div>
              <Button
                size="small"
                danger
                onClick={() => {
                  setImageFile(null);
                }}
              >
                Hủy ảnh
              </Button>
            </div>
          ) : !imageRemoved && (initialImageUrl || imageUrl) ? (
            <div className="flex items-center gap-3 p-2 bg-slate-50 border border-slate-200 rounded-xl">
              <img
                src={imageUrl || initialImageUrl}
                alt="Current preview"
                className="w-20 h-16 rounded-lg object-cover border border-slate-300"
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-700 truncate">
                  {imageUrl || initialImageUrl}
                </p>
                <p className="text-[11px] text-emerald-600 font-medium">
                  Ảnh đang sử dụng
                </p>
              </div>
              <Button
                size="small"
                danger
                onClick={() => {
                  setImageRemoved(true);
                  if (setImageUrl) setImageUrl("");
                }}
              >
                Xóa ảnh
              </Button>
            </div>
          ) : null}

          {/* Upload Button + URL input */}
          <div className="flex flex-col sm:flex-row gap-2">
            <Upload
              beforeUpload={(file) => {
                setImageFile(file);
                setImageRemoved(false);
                return false;
              }}
              maxCount={1}
              accept="image/*"
              showUploadList={false}
            >
              <Button icon={<UploadOutlined />} className="w-full sm:w-auto">
                {filePreview || (!imageRemoved && (initialImageUrl || imageUrl))
                  ? "Đổi ảnh từ máy tính"
                  : "Tải ảnh từ máy tính"}
              </Button>
            </Upload>

            {setImageUrl && (
              <Input
                placeholder="Hoặc dán URL ảnh trực tiếp (https://...)"
                value={imageUrl || ""}
                onChange={(e) => {
                  setImageUrl(e.target.value);
                  setImageFile(null);
                  setImageRemoved(false);
                }}
                className="flex-1"
                allowClear
              />
            )}
          </div>
        </div>
      </Form.Item>

      <Form.Item
        label={
          <span className="inline-flex items-center gap-2">
            <span>Đáp án các ô khuyết (Blank answers)</span>
            <Tag color={positions.length > 0 ? "blue" : "default"} className="rounded-lg">
              {positions.length} ô khuyết được phát hiện
            </Tag>
          </span>
        }
        required
        extra={
          <span className="text-xs text-[#64748b]">
            {positions.length === 0
              ? "Hãy nhập ít nhất một vị trí ô khuyết (ví dụ {{1}}) vào nội dung bài đọc ở trên."
              : "Mỗi ô bên dưới tương ứng với một vị trí ô khuyết trong bài đọc."}
          </span>
        }
      >
        {positions.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-[#cbd5e1] bg-[#f8fafc] p-6 text-center text-sm text-[#64748b]">
            Chưa phát hiện ô khuyết nào trong đoạn văn. Nhấn nút "+ Chèn nhanh ô khuyết" ở trên hoặc nhập ký hiệu {"{{1}}"} vào nội dung.
          </div>
        ) : (
          <div className="space-y-3">
            {positions.map((pos) => {
              const blank = blanks.find((b) => b.position === pos) ?? defaultBlank(pos);
              const context = findContext(passageText, pos);
              return (
                <div
                  key={pos}
                  className="rounded-2xl border-2 border-[#e6e6ed] bg-white p-3.5 space-y-2 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold text-xs">
                      <span>Ô khuyết</span>
                      <strong className="text-sm font-black text-indigo-900">({pos})</strong>
                    </span>
                    <span
                      className="text-xs text-[#64748b] truncate max-w-[320px]"
                      title={context}
                    >
                      Ngữ cảnh: {context.replace(/\{\{\s*\d+\s*\}\}/g, `(${pos}) ___`)}
                    </span>
                  </div>
                  <Input
                    placeholder={`Nhập đáp án cho ô (${pos})`}
                    value={blank.correctAnswer ?? ""}
                    onChange={(e) =>
                      updateBlank(pos, { correctAnswer: e.target.value })
                    }
                    className="rounded-xl"
                  />
                </div>
              );
            })}
          </div>
        )}
      </Form.Item>
    </>
  );
};

export default PassageFormFields;
