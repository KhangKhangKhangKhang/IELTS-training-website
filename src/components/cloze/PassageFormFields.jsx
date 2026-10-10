import React from "react";
import { Form, Input, InputNumber, Select, Upload, Button, Radio } from "antd";
import { PlusOutlined, UploadOutlined } from "@ant-design/icons";

const { TextArea } = Input;

const DIFFICULTY_OPTIONS = [
  { value: 1, label: "Easy" },
  { value: 2, label: "Medium" },
  { value: 3, label: "Hard" },
];

/**
 * Shared passage form fields. Caller owns state; this just binds inputs.
 * Props mirror the fields in CreatePassageDto / UpdatePassageDto.
 *
 * Blank shape (owned by caller):
 *   { position: number, kind: "text" | "seed", correctAnswer?: string, idVocabSeed?: string }
 *
 * On submit, caller should map blanks to DTO shape:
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
  const addBlank = () =>
    setBlanks([
      ...blanks,
      { position: blanks.length + 1, kind: "text", correctAnswer: "", idVocabSeed: undefined },
    ]);

  const updateBlank = (i, patch) => {
    const next = [...blanks];
    next[i] = { ...next[i], ...patch };
    setBlanks(next);
  };

  const removeBlank = (i) =>
    setBlanks(blanks.filter((_, idx) => idx !== i));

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

      <Form.Item label="Passage text" required>
        <TextArea
          value={passageText}
          onChange={(e) => setPassageText(e.target.value)}
          rows={8}
          placeholder='Use {{1}}, {{2}}, ... to mark blanks'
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

      <Form.Item label="Blanks" required>
        <div className="space-y-3">
          {blanks.map((b, i) => (
            <div
              key={i}
              className="rounded-lg border border-[#e6e6ed] bg-white p-3 space-y-2"
            >
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#64748b] w-16">
                  Blank {i + 1}
                </span>
                <Input
                  placeholder="position"
                  type="number"
                  min={1}
                  value={b.position}
                  onChange={(e) =>
                    updateBlank(i, { position: Number(e.target.value) })
                  }
                  style={{ width: 90 }}
                />
                <Radio.Group
                  value={b.kind}
                  onChange={(e) => updateBlank(i, { kind: e.target.value })}
                  optionType="button"
                  size="small"
                >
                  <Radio.Button value="text">Text</Radio.Button>
                  <Radio.Button value="seed">VocabSeed</Radio.Button>
                </Radio.Group>
                <Button
                  danger
                  size="small"
                  onClick={() => removeBlank(i)}
                >
                  Remove
                </Button>
              </div>
              {b.kind === "text" ? (
                <Input
                  placeholder="correctAnswer"
                  value={b.correctAnswer ?? ""}
                  onChange={(e) =>
                    updateBlank(i, { correctAnswer: e.target.value })
                  }
                />
              ) : (
                <Select
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  placeholder="Select a VocabSeed"
                  value={b.idVocabSeed}
                  onChange={(v) => updateBlank(i, { idVocabSeed: v })}
                  options={vocabSeedOptions}
                  style={{ width: "100%" }}
                />
              )}
            </div>
          ))}
        </div>
        <Button
          onClick={addBlank}
          icon={<PlusOutlined />}
          type="dashed"
          block
          className="mt-2"
        >
          Add blank
        </Button>
      </Form.Item>
    </>
  );
};

export default PassageFormFields;
