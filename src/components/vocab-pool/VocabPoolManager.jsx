import React, { useEffect, useState } from "react";
import {
  Table, Button, Modal, Form, Input, InputNumber, Select, Switch, message,
  Popconfirm, Space, Spin, Tag,
} from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined } from "@ant-design/icons";
import {
  createVocabSeedAPI,
  listVocabSeedsAPI,
  updateVocabSeedAPI,
  deleteVocabSeedAPI,
  toggleVerifyVocabSeedAPI,
} from "@/services/apiVocabPool";

const VOCAB_TYPE_OPTIONS = [
  "NOUN",
  "VERB",
  "ADJECTIVE",
  "ADVERB",
  "PHRASE",
  "IDIOM",
  "PREPOSITION",
  "CONJUNCTION",
].map((n) => ({ label: n, value: n }));

const VocabPoolManager = () => {
  const [seeds, setSeeds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState(undefined);
  const [verifiedFilter, setVerifiedFilter] = useState(undefined);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form] = Form.useForm();

  const load = async () => {
    setLoading(true);
    try {
      const res = await listVocabSeedsAPI({
        page, search: search || undefined, tier: tierFilter, verified: verifiedFilter,
      });
      setSeeds(res.data ?? []);
      setTotal(res.total ?? 0);
    } catch (e) {
      message.error(e?.response?.data?.message ?? "Lỗi tải pool");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, tierFilter, verifiedFilter]);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ tier: 1, isVerified: false, VocabType: "NOUN" });
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    form.setFieldsValue(row);
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    try {
      if (editing) {
        await updateVocabSeedAPI(editing.idSeed, values);
        message.success("Đã cập nhật");
      } else {
        await createVocabSeedAPI(values);
        message.success("Đã tạo");
      }
      setModalOpen(false);
      load();
    } catch (e) {
      if (e?.response?.data?.message) message.error(e.response.data.message);
    }
  };

  const handleDelete = async (idSeed) => {
    try {
      await deleteVocabSeedAPI(idSeed);
      message.success("Đã xoá");
      load();
    } catch (e) {
      message.error(e?.response?.data?.message ?? "Lỗi");
    }
  };

  const handleToggleVerify = async (idSeed) => {
    try {
      await toggleVerifyVocabSeedAPI(idSeed);
      message.success("Đã toggle verified");
      load();
    } catch (e) {
      message.error(e?.response?.data?.message ?? "Lỗi");
    }
  };

  const columns = [
    { title: "Word", dataIndex: "word", ellipsis: true },
    { title: "Loại", dataIndex: "VocabType", width: 90, render: (v) => <Tag>{v}</Tag> },
    { title: "Tier", dataIndex: "tier", width: 70 },
    {
      title: "Verified",
      dataIndex: "isVerified",
      width: 100,
      render: (v, row) => (
        <Switch checked={Boolean(v)} onChange={() => handleToggleVerify(row.idSeed)} size="small" />
      ),
    },
    { title: "Meaning", dataIndex: "meaning", ellipsis: true },
    {
      title: "",
      width: 130,
      render: (_, row) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(row)} />
          <Popconfirm title="Xoá seed?" onConfirm={() => handleDelete(row.idSeed)}>
            <Button size="small" icon={<DeleteOutlined />} danger />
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
              Vocab Pool
            </span>
            <h1 className="font-heading text-2xl font-black tracking-tight text-[#1e1b4b] mt-2">
              Quản lý VocabSeed ({total})
            </h1>
          </div>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Tạo seed mới
          </Button>
        </header>

        <Space wrap>
          <Input.Search
            placeholder="Tìm word"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onSearch={() => { setPage(1); load(); }}
            style={{ width: 240 }}
            allowClear
          />
          <Select
            allowClear
            placeholder="Tier"
            value={tierFilter}
            onChange={(v) => { setTierFilter(v); setPage(1); }}
            style={{ width: 100 }}
            options={[
              { label: "Tier 1", value: 1 },
              { label: "Tier 2", value: 2 },
              { label: "Tier 3", value: 3 },
            ]}
          />
          <Select
            allowClear
            placeholder="Verified"
            value={verifiedFilter}
            onChange={(v) => { setVerifiedFilter(v); setPage(1); }}
            style={{ width: 120 }}
            options={[
              { label: "Verified", value: true },
              { label: "Chưa", value: false },
            ]}
          />
        </Space>

        {loading ? (
          <div className="flex justify-center py-12"><Spin /></div>
        ) : (
          <Table
            rowKey="idSeed"
            columns={columns}
            dataSource={seeds}
            pagination={{
              current: page,
              pageSize: 20,
              total,
              onChange: setPage,
            }}
          />
        )}

        <Modal
          open={modalOpen}
          title={editing ? "Sửa VocabSeed" : "Tạo VocabSeed mới"}
          onCancel={() => setModalOpen(false)}
          onOk={handleSubmit}
          okText={editing ? "Lưu" : "Tạo"}
          cancelText="Huỷ"
        >
          <Form form={form} layout="vertical">
            <Form.Item label="Word" name="word" rules={[{ required: true, max: 100 }]}>
              <Input />
            </Form.Item>
            <Form.Item label="Meaning" name="meaning" rules={[{ required: true }]}>
              <Input.TextArea rows={2} />
            </Form.Item>
            <Form.Item label="Phonetic" name="phonetic">
              <Input />
            </Form.Item>
            <Form.Item label="Example" name="example">
              <Input.TextArea rows={2} />
            </Form.Item>
            <Form.Item label="IPA" name="ipa">
              <Input />
            </Form.Item>
            <Form.Item label="VocabType" name="VocabType" rules={[{ required: true }]}>
              <Select options={VOCAB_TYPE_OPTIONS} />
            </Form.Item>
            <Form.Item label="Tier (1-3)" name="tier" rules={[{ required: true }]}>
              <InputNumber min={1} max={3} />
            </Form.Item>
            <Form.Item label="Frequency Rank" name="frequencyRank">
              <InputNumber min={1} />
            </Form.Item>
            <Form.Item label="Verified" name="isVerified" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Form>
        </Modal>
      </div>
    </div>
  );
};

export default VocabPoolManager;
