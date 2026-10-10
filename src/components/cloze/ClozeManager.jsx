import React, { useEffect, useMemo, useState } from "react";
import {
  Table, Button, Modal, Form, Select, message, Popconfirm, Space, Spin, Tag,
} from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined } from "@ant-design/icons";
import { getAdminTopicsAPI } from "@/services/apiTopic";
import { listVocabSeedsAPI } from "@/services/apiVocabPool";
import {
  createAdminClozePassageAPI,
  updateAdminClozePassageAPI,
  getAdminClozePassagesAPI,
  deleteAdminClozePassageAPI,
} from "@/services/apiCloze";
import PassageFormFields from "./PassageFormFields";

// Internal blank shape: { position, correctAnswer } (text-only).
// BE DTO CreateBlankDto: { position, correctAnswer }
const blanksToDto = (blanks) =>
  blanks.map((b) => ({
    position: b.position,
    correctAnswer: b.correctAnswer ?? "",
  }));

// Map a BE blank row back to the internal shape. Legacy seed-mode rows
// (idVocabSeed set, correctAnswer null) need their seed resolved to the
// word so the form can show the actual answer.
const blankFromRow = (b, seedWordById) => {
  let answer = b.correctAnswer ?? "";
  if (!answer && b.idVocabSeed) {
    answer = seedWordById.get(b.idVocabSeed) ?? "";
  }
  return { position: b.position, correctAnswer: answer };
};

const ClozeManager = () => {
  const [passages, setPassages] = useState([]);
  const [topics, setTopics] = useState([]);
  const [vocabSeeds, setVocabSeeds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [topicFilter, setTopicFilter] = useState(undefined);
  const [activeFilter, setActiveFilter] = useState(undefined);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const [title, setTitle] = useState("");
  const [passageText, setPassageText] = useState("");
  const [difficulty, setDifficulty] = useState(1);
  const [idTopic, setIdTopic] = useState(undefined);
  const [blanks, setBlanks] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [imageRemoved, setImageRemoved] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      // Use admin endpoint so blanks include correctAnswer / idVocabSeed —
      // the public /cloze/passages strips those for student safety.
      const data = await getAdminClozePassagesAPI({ idTopic: topicFilter });
      setPassages(data ?? []);
    } catch (e) {
      message.error(e?.response?.data?.message ?? "Lỗi tải passages");
    } finally {
      setLoading(false);
    }
  };

  const loadTopics = async () => {
    try {
      const res = await getAdminTopicsAPI();
      setTopics(res ?? []);
    } catch {
      // ignore
    }
  };

  const loadVocabSeeds = async () => {
    try {
      const res = await listVocabSeedsAPI({ limit: 100 });
      setVocabSeeds(res.data ?? []);
    } catch {
      // ignore
    }
  };

  useEffect(() => { loadTopics(); }, []);
  useEffect(() => { loadVocabSeeds(); }, []);
  useEffect(() => { load(); }, [topicFilter]);

  const seedWordById = useMemo(
    () => new Map(vocabSeeds.map((s) => [s.idSeed, s.word])),
    [vocabSeeds],
  );

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setPassageText("");
    setDifficulty(1);
    setIdTopic(undefined);
    setBlanks([]);
    setImageFile(null);
    setImageRemoved(false);
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    setTitle(row.title);
    setPassageText(row.passageText);
    setDifficulty(row.difficulty ?? 1);
    setIdTopic(row.idTopic);
    setBlanks((row.blanks ?? []).map((b) => blankFromRow(b, seedWordById)));
    setImageFile(null);
    setImageRemoved(false);
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!title.trim() || !passageText.trim()) {
      message.error("Title và Passage text là bắt buộc");
      return;
    }
    const placeholderCount = (passageText.match(/\{\{\s*\d+\s*\}\}/g) ?? []).length;
    if (placeholderCount === 0) {
      message.error("Cần ít nhất 1 placeholder {{N}} trong passage text");
      return;
    }
    if (blanks.length === 0) {
      message.error("Cần nhập đáp án cho ít nhất 1 blank");
      return;
    }
    const dto = {
      title: title.trim(),
      passageText,
      difficulty,
      idTopic,
      blanks: blanksToDto(blanks),
      imageFile,
    };
    if (imageRemoved) dto.imageRemoved = true;
    try {
      if (editing) {
        await updateAdminClozePassageAPI(editing.idClozePassage, dto);
        message.success("Đã cập nhật passage");
      } else {
        await createAdminClozePassageAPI(dto);
        message.success("Đã tạo passage");
      }
      setModalOpen(false);
      load();
    } catch (e) {
      message.error(e?.response?.data?.message ?? "Lỗi");
    }
  };

  const handleDelete = async (idClozePassage) => {
    try {
      await deleteAdminClozePassageAPI(idClozePassage);
      message.success("Đã xoá");
      load();
    } catch (e) {
      message.error(e?.response?.data?.message ?? "Lỗi");
    }
  };

  const filtered = activeFilter === undefined
    ? passages
    : passages.filter((p) => Boolean(p.isActive) === activeFilter);

  const summarizeBlank = (b) => {
    if (b.correctAnswer) return b.correctAnswer;
    if (b.idVocabSeed) {
      const word = seedWordById.get(b.idVocabSeed);
      if (word) return word;
    }
    return <span className="text-[#94a3b8]">(none)</span>;
  };

  const columns = [
    { title: "Tiêu đề", dataIndex: "title", ellipsis: true },
    { title: "Chủ đề", dataIndex: "idTopic", render: (v) => topics.find((t) => t.idTopic === v)?.nameTopic ?? "—" },
    { title: "Độ khó", dataIndex: "difficulty" },
    {
      title: "Blanks",
      dataIndex: "blanks",
      render: (bs) => {
        if (!Array.isArray(bs) || bs.length === 0) return <span className="text-[#94a3b8]">—</span>;
        const preview = bs.slice(0, 3).map((b, i) => (
          <span key={i} className="mr-1">
            <Tag color="blue">{`{{${b.position}}}`}</Tag>
            <span className="text-sm">{summarizeBlank(b)}</span>
          </span>
        ));
        return (
          <div className="flex flex-wrap items-center gap-y-1">
            {preview}
            {bs.length > 3 && <span className="text-xs text-[#64748b]">+{bs.length - 3} more</span>}
          </div>
        );
      },
    },
    {
      title: "Trạng thái",
      dataIndex: "isActive",
      render: (v) => v ? <Tag color="green">Active</Tag> : <Tag>Draft</Tag>,
    },
    {
      title: "",
      render: (_, row) => (
        <Space>
          <Button icon={<EditOutlined />} onClick={() => openEdit(row)}>Sửa</Button>
          <Popconfirm title="Xoá passage?" onConfirm={() => handleDelete(row.idClozePassage)}>
            <Button icon={<DeleteOutlined />} danger>Xoá</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-4">
        <header className="flex items-center justify-between">
          <div>
            <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
              Quản lý Cloze
            </span>
            <h1 className="font-heading text-2xl font-black tracking-tight text-[#1e1b4b] mt-2">
              Cloze passages
            </h1>
          </div>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Tạo passage mới
          </Button>
        </header>

        <Space>
          <Select
            allowClear
            placeholder="Lọc theo chủ đề"
            value={topicFilter}
            onChange={setTopicFilter}
            style={{ width: 240 }}
            options={topics.map((t) => ({ label: t.nameTopic, value: t.idTopic }))}
          />
          <Select
            allowClear
            placeholder="Trạng thái"
            value={activeFilter}
            onChange={setActiveFilter}
            style={{ width: 160 }}
            options={[
              { label: "Active", value: true },
              { label: "Draft", value: false },
            ]}
          />
        </Space>

        {loading ? (
          <div className="flex justify-center py-12"><Spin /></div>
        ) : (
          <Table rowKey="idClozePassage" columns={columns} dataSource={filtered} />
        )}

        <Modal
          open={modalOpen}
          title={editing ? "Sửa passage" : "Tạo passage mới"}
          onCancel={() => setModalOpen(false)}
          onOk={handleSubmit}
          width={720}
          okText={editing ? "Lưu" : "Tạo"}
          cancelText="Huỷ"
        >
          <Form layout="vertical">
            <PassageFormFields
              title={title} setTitle={setTitle}
              passageText={passageText} setPassageText={setPassageText}
              difficulty={difficulty} setDifficulty={setDifficulty}
              idTopic={idTopic} setIdTopic={setIdTopic}
              topics={topics}
              blanks={blanks} setBlanks={setBlanks}
              imageFile={imageFile} setImageFile={setImageFile}
              imageRemoved={imageRemoved} setImageRemoved={setImageRemoved}
              initialImageUrl={editing?.imageUrl}
            />
          </Form>
        </Modal>
      </div>
    </div>
  );
};

export default ClozeManager;
