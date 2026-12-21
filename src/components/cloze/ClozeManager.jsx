import React, { useEffect, useMemo, useState } from "react";
import {
  Table, Button, Modal, Form, Input, Select, message, Popconfirm, Space, Spin, Tag,
} from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined, BookOutlined } from "@ant-design/icons";
import { getAdminTopicsAPI } from "@/services/apiTopic";
import { listVocabSeedsAPI } from "@/services/apiVocabPool";
import {
  createAdminClozePassageAPI,
  updateAdminClozePassageAPI,
  getAdminClozePassagesAPI,
  deleteAdminClozePassageAPI,
} from "@/services/apiCloze";
import PassageFormFields from "./PassageFormFields";
import StackedButton from "@/components/ui/StackedButton";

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

const DIFFICULTY_MAP = {
  1: { label: "Dễ", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  2: { label: "Vừa", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  3: { label: "Khó", cls: "bg-rose-50 text-rose-700 border-rose-200" },
};

const ClozeManager = ({ embedded = false }) => {
  const [passages, setPassages] = useState([]);
  const [topics, setTopics] = useState([]);
  const [vocabSeeds, setVocabSeeds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [topicFilter, setTopicFilter] = useState(undefined);
  const [activeFilter, setActiveFilter] = useState(undefined);
  const [searchTitle, setSearchTitle] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const [title, setTitle] = useState("");
  const [passageText, setPassageText] = useState("");
  const [difficulty, setDifficulty] = useState(1);
  const [idTopic, setIdTopic] = useState(undefined);
  const [blanks, setBlanks] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [imageUrl, setImageUrl] = useState("");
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
    setImageUrl("");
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
    setImageUrl(row.imageUrl || "");
    setImageRemoved(false);
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    if (!title.trim() || !passageText.trim()) {
      message.error("Tiêu đề và nội dung bài đọc là bắt buộc");
      return;
    }
    const placeholderCount = (passageText.match(/\{\{\s*\d+\s*\}\}/g) ?? []).length;
    if (placeholderCount === 0) {
      message.error("Cần ít nhất 1 vị trí ô khuyết {{1}} trong nội dung bài đọc");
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
      imageUrl: imageUrl.trim() || undefined,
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

  const filtered = passages.filter((p) => {
    if (activeFilter !== undefined && Boolean(p.isActive) !== activeFilter) {
      return false;
    }
    if (searchTitle.trim()) {
      return (p.title || "").toLowerCase().includes(searchTitle.trim().toLowerCase());
    }
    return true;
  });

  const summarizeBlank = (b) => {
    if (b.correctAnswer) return b.correctAnswer;
    if (b.idVocabSeed) {
      const word = seedWordById.get(b.idVocabSeed);
      if (word) return word;
    }
    return <span className="text-[#94a3b8]">(chưa chọn)</span>;
  };

  const columns = [
    {
      title: "Ảnh",
      dataIndex: "imageUrl",
      width: 76,
      render: (url) =>
        url ? (
          <img
            src={url}
            alt="thumb"
            className="w-14 h-10 rounded-xl object-cover border border-slate-200 shadow-sm"
          />
        ) : (
          <div className="w-14 h-10 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 text-xs">
            Trống
          </div>
        ),
    },
    {
      title: "Tiêu đề bài đọc",
      dataIndex: "title",
      render: (t) => (
        <span className="font-heading font-black text-slate-800 text-sm">
          {t}
        </span>
      ),
    },
    {
      title: "Chủ đề",
      dataIndex: "idTopic",
      width: 170,
      render: (v) => {
        const topicName = topics.find((t) => t.idTopic === v)?.nameTopic;
        return topicName ? (
          <span className="inline-block px-2.5 py-1 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold">
            {topicName}
          </span>
        ) : (
          <span className="text-slate-400 text-xs">—</span>
        );
      },
    },
    {
      title: "Độ khó",
      dataIndex: "difficulty",
      width: 100,
      render: (d) => {
        const meta = DIFFICULTY_MAP[d ?? 1] || DIFFICULTY_MAP[1];
        return (
          <span
            className={`inline-block px-2.5 py-0.5 rounded-lg border text-xs font-extrabold ${meta.cls}`}
          >
            {meta.label}
          </span>
        );
      },
    },
    {
      title: "Chỗ trống (Blanks)",
      dataIndex: "blanks",
      render: (bs) => {
        if (!Array.isArray(bs) || bs.length === 0)
          return <span className="text-slate-400 text-xs">—</span>;
        const preview = bs.slice(0, 3).map((b, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-200 text-xs mr-1.5 mb-1 text-slate-700 shadow-sm"
          >
            <span className="px-1.5 py-0.5 rounded-md bg-indigo-100 text-indigo-700 font-bold text-[11px]">
              ({b.position})
            </span>
            <span className="font-semibold">{summarizeBlank(b)}</span>
          </span>
        ));
        return (
          <div className="flex flex-wrap items-center">
            {preview}
            {bs.length > 3 && (
              <span className="text-xs text-slate-500 font-bold ml-1">
                +{bs.length - 3} nữa
              </span>
            )}
          </div>
        );
      },
    },
    {
      title: "Trạng thái",
      dataIndex: "isActive",
      width: 130,
      render: (v) =>
        v ? (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Đang hiển thị
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-bold">
            Bản nháp
          </span>
        ),
    },
    {
      title: "",
      width: 120,
      render: (_, row) => (
        <Space>
          <Button
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEdit(row)}
            className="rounded-lg border-slate-200 hover:border-indigo-400 hover:text-indigo-600"
          >
            Sửa
          </Button>
          <Popconfirm
            title="Xoá bài Cloze này?"
            okText="Xoá"
            cancelText="Huỷ"
            onConfirm={() => handleDelete(row.idClozePassage)}
          >
            <Button
              size="small"
              icon={<DeleteOutlined />}
              danger
              className="rounded-lg"
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const content = (
    <div className="space-y-4">
      {/* Filter & Action Card */}
      <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-4 md:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 flex-wrap">
        <Space wrap>
          <Input
            allowClear
            placeholder="Tìm theo tiêu đề bài đọc..."
            value={searchTitle}
            onChange={(e) => setSearchTitle(e.target.value)}
            style={{ width: 220 }}
            className="rounded-xl"
          />
          <Select
            allowClear
            placeholder="Lọc theo chủ đề"
            value={topicFilter}
            onChange={setTopicFilter}
            style={{ minWidth: 200 }}
            className="rounded-xl"
            options={topics.map((t) => ({
              label: t.nameTopic,
              value: t.idTopic,
            }))}
          />
          <Select
            allowClear
            placeholder="Trạng thái"
            value={activeFilter}
            onChange={setActiveFilter}
            style={{ width: 150 }}
            options={[
              { label: "Đang hiển thị", value: true },
              { label: "Bản nháp", value: false },
            ]}
          />
          <span className="text-xs text-slate-500 font-bold ml-1">
            Tổng cộng: {filtered.length} bài
          </span>
        </Space>

        <StackedButton tone="indigo" size="md" onClick={openCreate}>
          + Tạo bài Cloze mới
        </StackedButton>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-5 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <Spin size="large" />
          </div>
        ) : (
          <Table
            rowKey="idClozePassage"
            columns={columns}
            dataSource={filtered}
            pagination={{
              pageSize: 10,
              showTotal: (total) => `Tổng ${total} bài cloze`,
            }}
          />
        )}
      </div>

      {/* Modal Create / Edit */}
      <Modal
        open={modalOpen}
        title={
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <BookOutlined />
            </div>
            <span
              className="font-heading font-black text-slate-800 text-lg"
              style={{ fontFamily: "Nunito" }}
            >
              {editing ? "Chỉnh sửa bài Cloze" : "Tạo bài Cloze mới"}
            </span>
          </div>
        }
        onCancel={() => setModalOpen(false)}
        footer={[
          <Button
            key="cancel"
            onClick={() => setModalOpen(false)}
            className="rounded-xl"
          >
            Huỷ bỏ
          </Button>,
          <Button
            key="submit"
            type="primary"
            onClick={handleSubmit}
            className="rounded-xl bg-[#6366f1] hover:bg-[#4f46e5] font-bold"
          >
            {editing ? "Lưu thay đổi" : "Tạo bài tập"}
          </Button>,
        ]}
        width={760}
      >
        <Form layout="vertical" className="pt-3">
          <PassageFormFields
            title={title}
            setTitle={setTitle}
            passageText={passageText}
            setPassageText={setPassageText}
            difficulty={difficulty}
            setDifficulty={setDifficulty}
            idTopic={idTopic}
            setIdTopic={setIdTopic}
            topics={topics}
            blanks={blanks}
            setBlanks={setBlanks}
            imageFile={imageFile}
            setImageFile={setImageFile}
            imageUrl={imageUrl}
            setImageUrl={setImageUrl}
            imageRemoved={imageRemoved}
            setImageRemoved={setImageRemoved}
            initialImageUrl={editing?.imageUrl}
          />
        </Form>
      </Modal>
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="min-h-screen w-full bg-[#fafafc] p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-5">
        <header className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-5 md:p-6 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
              Quản lý Cloze Test
            </span>
            <h1
              className="text-2xl font-black text-[#1e1b4b] mt-1"
              style={{ fontFamily: "Nunito" }}
            >
              Danh sách bài đọc điền khuyết
            </h1>
          </div>
        </header>
        {content}
      </div>
    </div>
  );
};

export default ClozeManager;
