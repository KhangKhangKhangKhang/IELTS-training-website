import React from "react";
import { Form, Input, InputNumber, Select, Upload, Button } from "antd";
import { PlusOutlined, UploadOutlined } from "@ant-design/icons";

const { TextArea } = Input;

/**
 * Shared passage form fields. Caller owns state; this just binds inputs.
 * Props mirror the fields in CreatePassageDto / UpdatePassageDto.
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
}) => {
  const addBlank = () => setBlanks([...blanks, { position: blanks.length + 1, correctAnswer: "" }]);
  const updateBlank = (i, key, val) => {
    const next = [...blanks];
    next[i] = { ...next[i], [key]: val };
    setBlanks(next);
  };
  const removeBlank = (i) => setBlanks(blanks.filter((_, idx) => idx !== i));

  return (
    <>
      <Form.Item label="Tiêu đề" required>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
      </Form.Item>
      <Form.Item label="Đoạn văn" required>
        <TextArea
          value={passageText}
          onChange={(e) => setPassageText(e.target.value)}
          rows={8}
          placeholder='Dùng {{1}}, {{2}}, ... để đánh dấu chỗ trống'
        />
      </Form.Item>
      <Form.Item label="Độ khó (1-5)">
        <InputNumber min={1} max={5} value={difficulty} onChange={setDifficulty} />
      </Form.Item>
      <Form.Item label="Chủ đề">
        <Select
          allowClear
          value={idTopic}
          onChange={setIdTopic}
          options={topics.map((t) => ({ label: t.nameTopic, value: t.idTopic }))}
          placeholder="Chọn chủ đề (tuỳ chọn)"
        />
      </Form.Item>

      <Form.Item label="Ảnh minh hoạ">
        {initialImageUrl && !imageRemoved && !imageFile && (
          <div className="mb-2">
            <img src={initialImageUrl} alt="current" className="max-h-32 rounded" />
            <Button size="small" danger className="ml-2" onClick={() => setImageRemoved(true)}>
              Xoá ảnh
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
          <Button icon={<UploadOutlined />}>Chọn ảnh mới</Button>
        </Upload>
      </Form.Item>

      <Form.Item label="Đáp án blanks" >
        {blanks.map((b, i) => (
          <div key={i} className="flex gap-2 mb-2">
            <Input
              placeholder="position"
              type="number"
              value={b.position}
              onChange={(e) => updateBlank(i, "position", Number(e.target.value))}
              style={{ width: 100 }}
            />
            <Input
              placeholder="correctAnswer"
              value={b.correctAnswer}
              onChange={(e) => updateBlank(i, "correctAnswer", e.target.value)}
            />
            <Button danger onClick={() => removeBlank(i)}>Xoá</Button>
          </div>
        ))}
        <Button onClick={addBlank} icon={<PlusOutlined />} type="dashed" block>
          Thêm blank
        </Button>
      </Form.Item>
    </>
  );
};

export default PassageFormFields;
