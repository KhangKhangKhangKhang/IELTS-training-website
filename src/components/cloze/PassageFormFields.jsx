import React, { useMemo, useEffect } from "react";
import { Form, Input, Select, Upload, Button, Radio, Tag } from "antd";
import { UploadOutlined } from "@ant-design/icons";

const { TextArea } = Input;

const DIFFICULTY_OPTIONS = [
  { value: 1, label: "Easy" },
  { value: 2, label: "Medium" },
  { value: 3, label: "Hard" },
];

// Match {{1}}, {{2}}, etc. (positive integer). Whitespace inside braces allowed.
const PLACEHOLDER_RE = /\{\{\s*(\d+)\s*\}\}/g;

// Find a short context snippet (≤ 30 chars) around the first occurrence of a
// given placeholder so the teacher can see where it lives in the passage.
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

/**
 * Shared passage form fields. Caller owns state; this just binds inputs.
 *
 * UX model: the teacher types the passage text with `{{1}}`, `{{2}}`, ... placeholders
 * (just like a student would see during the test). For each unique placeholder
 * the component auto-renders an inline answer row right below the text area —
 * position comes from the placeholder number, so the teacher never types it.
 *
 * Blank shape (owned by caller):
 *   { position: number, kind: "text" | "seed", correctAnswer?: string, idVocabSeed?: string }
 *
 * On submit, caller maps blanks to DTO shape:
 *   text: { position, correctAnswer }
 *   seed: { position, idVocabSeed }
 */
const PassageFormFields = ({
  title, setTitle,
  passageText, setPassageText,
  difficulty, setDifficulty,
  idTopic, setIdTopic,
  topics,
  blanks, setBlanks,
  imageFile, setImageFile,
  imageRemoved, setImageRemoved,
  initialImageUrl,
  vocabSeeds = [],
}) => {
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

  // Sync the blanks array with detected positions:
  //   - Keep existing entries whose position is still present, preserving their
  //     kind/answer/seed (so we don't wipe a teacher's typed answer just because
  //     they added or removed a different placeholder).
  //   - Add new entries for positions that just appeared.
  //   - Drop entries whose position no longer exists in the text.
  useEffect(() => {
    const byPosition = new Map(blanks.map((b) => [b.position, b]));
    const next = positions.map(
      (pos) =>
        byPosition.get(pos) ?? {
          position: pos,
          kind: "text",
          correctAnswer: "",
          idVocabSeed: undefined,
        },
    );
    const sameLength = next.length === blanks.length;
    const sameOrder = next.every(
      (b, i) => blanks[i] && blanks[i].position === b.position,
    );
    if (!(sameLength && sameOrder)) setBlanks(next);
  }, [positions, blanks, setBlanks]);

  const updateBlank = (position, patch) => {
    setBlanks((current) =>
      current.map((b) => (b.position === position ? { ...b, ...patch } : b)),
    );
  };

  const vocabSeedOptions = vocabSeeds.map((s) => ({
    label: s.meaning ? `${s.word} — ${s.meaning}` : s.word,
    value: s.idSeed,
  }));

  return (
    <>
      <Form.Item label="Title" required>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          placeholder="e.g. Crime in the City"
        />
      </Form.Item>

      <Form.Item
        label="Passage text"
        required
        extra={
          <span className="text-xs text-[#64748b]">
            Use <code className="px-1 bg-[#f1f5f9] rounded">{"{{1}}"}</code>,{" "}
            <code className="px-1 bg-[#f1f5f9] rounded">{"{{2}}"}</code>, … to
            mark each blank — answer fields appear below automatically.
          </span>
        }
      >
        <TextArea
          value={passageText}
          onChange={(e) => setPassageText(e.target.value)}
          rows={8}
          placeholder="The {{1}} of {{2}} has increased significantly…"
        />
      </Form.Item>

      <Form.Item label="Difficulty">
        <Select
          value={difficulty}
          onChange={setDifficulty}
          options={DIFFICULTY_OPTIONS}
        />
      </Form.Item>

      <Form.Item label="Topic">
        <Select
          allowClear
          value={idTopic}
          onChange={setIdTopic}
          options={topics.map((t) => ({ label: t.nameTopic, value: t.idTopic }))}
          placeholder="Select a topic (optional)"
        />
      </Form.Item>

      <Form.Item label="Cover image">
        {initialImageUrl && !imageRemoved && !imageFile && (
          <div className="mb-2">
            <img src={initialImageUrl} alt="current" className="max-h-32 rounded" />
            <Button
              size="small"
              danger
              className="ml-2"
              onClick={() => setImageRemoved(true)}
            >
              Remove image
            </Button>
          </div>
        )}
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
          <Button icon={<UploadOutlined />}>Choose new image</Button>
        </Upload>
      </Form.Item>

      <Form.Item
        label={
          <span className="inline-flex items-center gap-2">
            Blank answers
            <Tag color={positions.length > 0 ? "blue" : "default"}>
              {positions.length} detected
            </Tag>
          </span>
        }
        required
        extra={
          <span className="text-xs text-[#64748b]">
            {positions.length === 0
              ? "Type at least one placeholder in the passage text above."
              : "Each answer matches a placeholder in the passage."}
          </span>
        }
      >
        {positions.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#cbd5e1] bg-[#f8fafc] p-4 text-center text-sm text-[#64748b]">
            No {"{{N}}"} placeholders found yet.
          </div>
        ) : (
          <div className="space-y-3">
            {positions.map((pos) => {
              const blank = blanks.find((b) => b.position === pos) ?? {
                position: pos,
                kind: "text",
                correctAnswer: "",
                idVocabSeed: undefined,
              };
              const context = findContext(passageText, pos);
              return (
                <div
                  key={pos}
                  className="rounded-lg border border-[#e6e6ed] bg-white p-3 space-y-2"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Tag color="blue" className="font-mono">
                      {`{{${pos}}}`}
                    </Tag>
                    <span
                      className="text-xs text-[#64748b] font-mono truncate max-w-[280px]"
                      title={context}
                    >
                      {context}
                    </span>
                    <Radio.Group
                      value={blank.kind}
                      onChange={(e) =>
                        updateBlank(pos, {
                          kind: e.target.value,
                          // Clear the field that doesn't apply when switching.
                          ...(e.target.value === "text"
                            ? { idVocabSeed: undefined }
                            : { correctAnswer: "" }),
                        })
                      }
                      optionType="button"
                      size="small"
                    >
                      <Radio.Button value="text">Text</Radio.Button>
                      <Radio.Button value="seed">VocabSeed</Radio.Button>
                    </Radio.Group>
                  </div>
                  {blank.kind === "text" ? (
                    <Input
                      placeholder={`Answer for {{${pos}}}`}
                      value={blank.correctAnswer ?? ""}
                      onChange={(e) =>
                        updateBlank(pos, { correctAnswer: e.target.value })
                      }
                    />
                  ) : (
                    <Select
                      allowClear
                      showSearch
                      optionFilterProp="label"
                      placeholder="Select a VocabSeed"
                      value={blank.idVocabSeed}
                      onChange={(v) => updateBlank(pos, { idVocabSeed: v })}
                      options={vocabSeedOptions}
                      style={{ width: "100%" }}
                    />
                  )}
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
