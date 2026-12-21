import React, { useEffect, useState } from "react";
import {
  Table, Button, Modal, Form, Input, InputNumber, Select, Switch, message,
  Popconfirm, Space, Spin, Tag, Upload, Alert,
} from "antd";
import {
  PlusOutlined, EditOutlined, DeleteOutlined, FileExcelOutlined,
  DownloadOutlined, InboxOutlined, CheckCircleOutlined, BookOutlined,
} from "@ant-design/icons";
import {
  createVocabSeedAPI,
  listVocabSeedsAPI,
  updateVocabSeedAPI,
  deleteVocabSeedAPI,
  toggleVerifyVocabSeedAPI,
  bulkImportVocabPoolAPI,
  downloadVocabTemplateAPI,
  uploadVocabImageAPI,
} from "@/services/apiVocabPool";
import VocabImage from "@/components/Vocab/VocabImage";
import StackedButton from "@/components/ui/StackedButton";
import { VOCAB_TYPE_OPTIONS, formatVocabType } from "@/utils/humanLabels";

const TYPE_STYLE_MAP = {
  NOUN: "bg-indigo-50 text-indigo-700 border-indigo-200",
  VERB: "bg-emerald-50 text-emerald-700 border-emerald-200",
  ADJECTIVE: "bg-amber-50 text-amber-700 border-amber-200",
  ADVERB: "bg-cyan-50 text-cyan-700 border-cyan-200",
  PHRASE: "bg-purple-50 text-purple-700 border-purple-200",
  IDIOM: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200",
  PREPOSITION: "bg-teal-50 text-teal-700 border-teal-200",
  CONJUNCTION: "bg-blue-50 text-blue-700 border-blue-200",
};

const TIER_STYLE_MAP = {
  1: { label: "Tier 1", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  2: { label: "Tier 2", cls: "bg-amber-50 text-amber-700 border-amber-200" },
  3: { label: "Tier 3", cls: "bg-rose-50 text-rose-700 border-rose-200" },
};

const VocabPoolManager = ({ embedded = false }) => {
  const [seeds, setSeeds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState(undefined);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [form] = Form.useForm();
  const watchedImageUrl = Form.useWatch("imageUrl", form);
  const watchedWord = Form.useWatch("word", form);

  // Bulk Import state
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importFile, setImportFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);

  const handleDownloadTemplate = async () => {
    try {
      const blob = await downloadVocabTemplateAPI();
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "Mau_Nhap_Tu_Vung_Vocab_Pool.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      message.success("Đã tải file mẫu Excel thành công!");
    } catch (e) {
      message.error(e?.response?.data?.message ?? "Lỗi tải file mẫu");
    }
  };

  const handleExecuteImport = async () => {
    if (!importFile) {
      message.warning("Vui lòng chọn file Excel hoặc CSV trước!");
      return;
    }
    setImporting(true);
    setImportResult(null);
    try {
      const res = await bulkImportVocabPoolAPI(importFile);
      setImportResult(res);
      message.success(
        `Nạp thành công! Tạo mới: ${res.imported}, cập nhật: ${res.updated}`,
      );
      load();
    } catch (e) {
      message.error(e?.response?.data?.message ?? "Lỗi nạp dữ liệu từ file");
    } finally {
      setImporting(false);
    }
  };

  const load = async (overrides = {}) => {
    const targetPage = overrides.page ?? page;
    const targetSearch = overrides.search !== undefined ? overrides.search : search;
    const targetTier = overrides.tier !== undefined ? overrides.tier : tierFilter;
    setLoading(true);
    try {
      const res = await listVocabSeedsAPI({
        page: targetPage,
        search: targetSearch.trim() || undefined,
        tier: targetTier,
      });
      setSeeds(res.data ?? []);
      setTotal(res.total ?? 0);
    } catch (e) {
      message.error(e?.response?.data?.message ?? "Lỗi tải kho từ vựng");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, tierFilter]);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ tier: 1, VocabType: "NOUN" });
    setModalOpen(true);
  };

  const openEdit = (row) => {
    setEditing(row);
    form.setFieldsValue(row);
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    const payload = { isVerified: true, ...values };
    try {
      if (editing) {
        await updateVocabSeedAPI(editing.idSeed, payload);
        message.success("Đã cập nhật");
      } else {
        await createVocabSeedAPI(payload);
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
      message.success("Đã cập nhật trạng thái xác minh");
      load();
    } catch (e) {
      message.error(e?.response?.data?.message ?? "Lỗi");
    }
  };

  const handleUploadImage = async (file) => {
    setImageUploading(true);
    try {
      const res = await uploadVocabImageAPI(file);
      const url = res?.imageUrl || res?.data?.imageUrl;
      if (url) {
        form.setFieldValue("imageUrl", url);
        message.success("Đã tải ảnh minh họa thành công");
      }
    } catch (e) {
      message.error(e?.response?.data?.message ?? "Không thể tải ảnh lên");
    } finally {
      setImageUploading(false);
    }
    return false;
  };

  const columns = [
    {
      title: "Ảnh",
      dataIndex: "imageUrl",
      width: 68,
      render: (url, row) => <VocabImage src={url} word={row.word} size="sm" />,
    },
    {
      title: "Từ vựng (Word)",
      dataIndex: "word",
      width: 180,
      render: (w, row) => (
        <div className="flex flex-col">
          <span className="font-heading font-black text-slate-800 text-sm">
            {w}
          </span>
          {row.phonetic && (
            <span className="text-xs text-slate-400 font-mono">
              {row.phonetic}
            </span>
          )}
        </div>
      ),
    },
    {
      title: "Loại từ",
      dataIndex: "VocabType",
      width: 120,
      render: (v) => {
        const cls =
          TYPE_STYLE_MAP[v] || "bg-slate-100 text-slate-700 border-slate-200";
        return (
          <span
            className={`inline-block px-2.5 py-0.5 rounded-lg border text-xs font-extrabold ${cls}`}
          >
            {formatVocabType(v)}
          </span>
        );
      },
    },
    {
      title: "Cấp độ",
      dataIndex: "tier",
      width: 90,
      render: (t) => {
        const meta = TIER_STYLE_MAP[t] || TIER_STYLE_MAP[1];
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
      title: "Định nghĩa & Ví dụ",
      dataIndex: "meaning",
      render: (m, row) => (
        <div className="max-w-md">
          <p className="text-xs text-slate-800 font-medium line-clamp-2">{m}</p>
          {row.example && (
            <p className="text-[11px] text-slate-400 italic line-clamp-1 mt-0.5">
              "{row.example}"
            </p>
          )}
        </div>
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
            title="Xoá từ vựng này khỏi Pool?"
            okText="Xoá"
            cancelText="Huỷ"
            onConfirm={() => handleDelete(row.idSeed)}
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
      <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-4 md:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 flex-wrap">
        <Space wrap>
          <Input.Search
            placeholder="Tìm từ vựng..."
            value={search}
            onChange={(e) => {
              const val = e.target.value;
              setSearch(val);
              if (val === "") {
                setPage(1);
                load({ page: 1, search: "" });
              }
            }}
            onSearch={(val) => {
              setSearch(val);
              setPage(1);
              load({ page: 1, search: val });
            }}
            style={{ width: 220 }}
            allowClear
            className="rounded-xl"
          />
          <Select
            allowClear
            placeholder="Cấp độ (Tier)"
            value={tierFilter}
            onChange={(v) => {
              setTierFilter(v);
              setPage(1);
            }}
            style={{ width: 130 }}
            options={[
              { label: "Tier 1 (Cơ bản)", value: 1 },
              { label: "Tier 2 (Trung cấp)", value: 2 },
              { label: "Tier 3 (Nâng cao)", value: 3 },
            ]}
          />
          <span className="text-xs text-slate-500 font-bold ml-1">
            Tổng cộng: {total} từ
          </span>
        </Space>

        <div className="flex items-center gap-2 flex-wrap">
          <StackedButton
            tone="ghost"
            size="md"
            onClick={handleDownloadTemplate}
          >
            Tải file mẫu Excel
          </StackedButton>
          <StackedButton
            tone="cyan"
            size="md"
            onClick={() => {
              setImportFile(null);
              setImportResult(null);
              setImportModalOpen(true);
            }}
          >
            Nạp Excel / CSV
          </StackedButton>
          <StackedButton tone="indigo" size="md" onClick={openCreate}>
            + Thêm từ mới
          </StackedButton>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-5 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <Spin size="large" />
          </div>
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
              showTotal: (total) => `Tổng ${total} từ vựng`,
            }}
          />
        )}
      </div>

      {/* Modal Create / Edit Seed */}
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
              {editing ? "Chỉnh sửa từ vựng" : "Tạo từ vựng mới vào Pool"}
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
            {editing ? "Lưu thay đổi" : "Lưu vào Pool"}
          </Button>,
        ]}
        width={680}
      >
        <Form form={form} layout="vertical" className="pt-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
            <Form.Item
              label="Từ vựng (Word)"
              name="word"
              rules={[{ required: true, message: "Vui lòng nhập từ vựng" }]}
            >
              <Input placeholder="e.g. abandon" className="rounded-xl" />
            </Form.Item>
            <Form.Item
              label="Loại từ"
              name="VocabType"
              rules={[{ required: true, message: "Vui lòng chọn loại từ" }]}
            >
              <Select options={VOCAB_TYPE_OPTIONS} className="rounded-xl" />
            </Form.Item>
          </div>

          <Form.Item
            label="Định nghĩa (Meaning)"
            name="meaning"
            rules={[{ required: true, message: "Vui lòng nhập định nghĩa" }]}
          >
            <Input.TextArea
              rows={2}
              placeholder="e.g. từ bỏ, ruồng bỏ"
              className="rounded-xl"
            />
          </Form.Item>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
            <Form.Item label="Phiên âm (Phonetic)" name="phonetic">
              <Input placeholder="e.g. /əˈbæn.dən/" className="rounded-xl" />
            </Form.Item>
            <Form.Item label="Cấp độ (Tier 1-3)" name="tier">
              <Select
                options={[
                  { label: "Tier 1 - Cơ bản (A1-B1)", value: 1 },
                  { label: "Tier 2 - Trung cấp (B2-C1)", value: 2 },
                  { label: "Tier 3 - Nâng cao (C2/IELTS 8+)", value: 3 },
                ]}
                className="rounded-xl"
              />
            </Form.Item>
          </div>

          <Form.Item label="Câu ví dụ (Example)" name="example">
            <Input.TextArea
              rows={2}
              placeholder="e.g. He abandoned his car after the accident."
              className="rounded-xl"
            />
          </Form.Item>

          <Form.Item label="Ảnh minh họa (Image URL hoặc tải ảnh lên)">
            <div className="flex items-start gap-3">
              <VocabImage src={watchedImageUrl} word={watchedWord} size="md" />
              <div className="flex-1 space-y-2">
                <Form.Item name="imageUrl" noStyle>
                  <Input
                    placeholder="https://... (tự điền khi tải ảnh hoặc dán URL)"
                    className="rounded-xl"
                    allowClear
                  />
                </Form.Item>
                <Upload
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  showUploadList={false}
                  beforeUpload={handleUploadImage}
                >
                  <Button
                    loading={imageUploading}
                    className="rounded-xl text-xs font-bold"
                  >
                    Tải ảnh từ máy (Cloudinary)
                  </Button>
                </Upload>
              </div>
            </div>
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal Bulk Import từ file Excel / CSV */}
      <Modal
        open={importModalOpen}
        title={
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
              <FileExcelOutlined />
            </div>
            <span
              className="font-heading font-black text-slate-800 text-lg"
              style={{ fontFamily: "Nunito" }}
            >
              Nạp từ vựng hàng loạt từ file Excel / CSV
            </span>
          </div>
        }
        onCancel={() => {
          if (!importing) {
            setImportModalOpen(false);
            setImportFile(null);
            setImportResult(null);
          }
        }}
        footer={[
          <Button
            key="cancel"
            disabled={importing}
            onClick={() => {
              setImportModalOpen(false);
              setImportFile(null);
              setImportResult(null);
            }}
            className="rounded-xl"
          >
            Đóng
          </Button>,
          <Button
            key="import"
            type="primary"
            loading={importing}
            disabled={!importFile}
            onClick={handleExecuteImport}
            className="rounded-xl bg-emerald-600 hover:bg-emerald-500 font-bold"
          >
            Bắt đầu nạp vào hệ thống
          </Button>,
        ]}
        width={660}
      >
        <div className="space-y-4 py-2">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl space-y-2 text-xs text-slate-600">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">
                Định dạng các cột trong file:
              </span>
              <Button
                size="small"
                type="link"
                icon={<DownloadOutlined />}
                onClick={handleDownloadTemplate}
                className="p-0 text-indigo-600 font-bold"
              >
                Tải file mẫu (.xlsx)
              </Button>
            </div>
            <p>
              File cần có các cột:{" "}
              <code className="bg-slate-200 px-1 rounded font-semibold text-slate-800">
                Word
              </code>{" "}
              (Bắt buộc),{" "}
              <code className="bg-slate-200 px-1 rounded font-semibold text-slate-800">
                Meaning
              </code>{" "}
              (Bắt buộc),{" "}
              <code className="bg-slate-200 px-1 rounded">Type</code> (NOUN,
              VERB, ADJECTIVE, ADVERB, IDIOM...),{" "}
              <code className="bg-slate-200 px-1 rounded">Phonetic</code>,{" "}
              <code className="bg-slate-200 px-1 rounded">Example</code>,{" "}
              <code className="bg-slate-200 px-1 rounded">Tier</code> (1-3).
            </p>
            <p className="text-[11px] text-slate-500">
              * Nếu từ vựng đã tồn tại trong Pool, hệ thống sẽ tự động cập nhật
              định nghĩa & ví dụ mới.
            </p>
          </div>

          <Upload.Dragger
            name="file"
            multiple={false}
            maxCount={1}
            accept=".xlsx,.xls,.csv"
            beforeUpload={(file) => {
              setImportFile(file);
              setImportResult(null);
              return false;
            }}
            onRemove={() => {
              setImportFile(null);
              setImportResult(null);
            }}
            fileList={importFile ? [importFile] : []}
            disabled={importing}
            className="p-4 rounded-2xl border-2 border-dashed border-slate-300 hover:border-emerald-500 transition-colors"
          >
            <p className="ant-upload-drag-icon text-3xl text-emerald-600 mb-2">
              <InboxOutlined />
            </p>
            <p className="text-sm font-semibold text-slate-700">
              Nhấp hoặc kéo thả file Excel / CSV vào đây
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Hỗ trợ file định dạng .xlsx, .xls, .csv
            </p>
          </Upload.Dragger>

          {importResult && (
            <div className="space-y-3 pt-2">
              <Alert
                type={importResult.errors?.length > 0 ? "warning" : "success"}
                showIcon
                message={
                  <div className="text-sm font-semibold">
                    Kết quả nạp: Tổng cộng {importResult.total} dòng
                  </div>
                }
                description={
                  <div className="text-xs space-y-1 mt-1 text-slate-700">
                    <div>
                      ✅ <strong>{importResult.imported}</strong> từ mới được
                      thêm vào Pool.
                    </div>
                    <div>
                      🔄 <strong>{importResult.updated}</strong> từ đã có được
                      cập nhật thông tin.
                    </div>
                    {importResult.skipped > 0 && (
                      <div className="text-amber-700">
                        ⚠️ <strong>{importResult.skipped}</strong> dòng bị bỏ
                        qua hoặc gặp lỗi.
                      </div>
                    )}
                  </div>
                }
                className="rounded-2xl"
              />

              {importResult.errors?.length > 0 && (
                <div className="max-h-36 overflow-y-auto p-2 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 space-y-1">
                  <p className="font-bold text-red-800">
                    Chi tiết các dòng không hợp lệ:
                  </p>
                  {importResult.errors.map((err, idx) => (
                    <div key={idx}>
                      • Dòng {err.row}
                      {err.word ? ` ("${err.word}")` : ""}: {err.error}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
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
              Kho từ vựng tập trung
            </span>
            <h1
              className="text-2xl font-black text-[#1e1b4b] mt-1"
              style={{ fontFamily: "Nunito" }}
            >
              Quản lý Vocab Pool ({total})
            </h1>
          </div>
        </header>
        {content}
      </div>
    </div>
  );
};

export default VocabPoolManager;
