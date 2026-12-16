import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Spin, message, Popconfirm, Modal } from "antd";
import { ArrowLeft, Plus, Trash2, Save, FileText, Pencil, Check } from "lucide-react";
import {
  getAdminTopicsAPI,
  renameAdminTopicAPI,
  addTopicSeedAPI,
  removeTopicSeedAPI,
} from "@/services/apiTopic";
import {
  getClozePassagesAPI,
  deleteAdminClozePassageAPI,
} from "@/services/apiCloze";
import API from "@/services/axios.custom";

const DIFFICULTY_LABEL = { 1: "Dễ", 2: "Vừa", 3: "Khó" };
const DIFFICULTY_STYLES = {
  1: "bg-emerald-50 text-emerald-700 border-emerald-200",
  2: "bg-amber-50 text-amber-700 border-amber-200",
  3: "bg-red-50 text-red-700 border-red-200",
};

const AdminTopicEdit = () => {
  const { idTopic } = useParams();
  const navigate = useNavigate();

  const [topic, setTopic] = useState(null);
  const [name, setName] = useState("");
  const [seeds, setSeeds] = useState([]);
  const [passages, setPassages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingName, setSavingName] = useState(false);
  const [saved, setSaved] = useState(false);

  // Add-seed modal state
  const [showAdd, setShowAdd] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const list = await getAdminTopicsAPI();
      const found = (Array.isArray(list) ? list : []).find((t) => t.idTopic === idTopic);
      if (!found) {
        message.error("Không tìm thấy chủ đề");
        navigate("/admin/topics");
        return;
      }
      setTopic(found);
      setName(found.nameTopic);

      const seedsRes = await API.get(`/topic/${idTopic}/seeds/${found.idUser ?? "system"}`).catch(
        () => ({ data: { data: [] } }),
      );
      setSeeds(seedsRes?.data?.data ?? []);

      const passagesRes = await getClozePassagesAPI({ idTopic });
      const passageList = passagesRes?.data ?? passagesRes ?? [];
      setPassages(Array.isArray(passageList) ? passageList : []);
    } catch {
      message.error("Không thể tải chi tiết chủ đề");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idTopic]);

  const handleRename = async () => {
    if (!name.trim() || name === topic.nameTopic) return;
    setSavingName(true);
    try {
      await renameAdminTopicAPI(idTopic, name.trim());
      setSaved(true);
      window.setTimeout(() => setSaved(false), 1800);
      await load();
    } catch {
      message.error("Đổi tên thất bại");
    } finally {
      setSavingName(false);
    }
  };

  const handleRemoveSeed = async (idSeed) => {
    try {
      await removeTopicSeedAPI(idTopic, idSeed);
      message.success("Đã gỡ từ khỏi chủ đề");
      await load();
    } catch {
      message.error("Gỡ thất bại");
    }
  };

  const handleDeletePassage = async (idClozePassage) => {
    try {
      await deleteAdminClozePassageAPI(idClozePassage);
      message.success("Đã xoá passage (soft delete)");
      await load();
    } catch (e) {
      const msg = e?.response?.data?.message ?? "Xoá thất bại";
      message.error(msg);
    }
  };

  // Search VocabSeed by word
  useEffect(() => {
    if (!searchTerm || searchTerm.length < 2) {
      setSearchResults([]);
      return;
    }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await API.get(
          `/vocab-pool/list?search=${encodeURIComponent(searchTerm)}&limit=20`,
        );
        const list = res?.data?.data ?? res?.data ?? [];
        setSearchResults(Array.isArray(list) ? list.slice(0, 20) : []);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [searchTerm]);

  const handleAddSeed = async (idSeed, word) => {
    try {
      await addTopicSeedAPI(idTopic, idSeed);
      message.success(`Đã thêm "${word}" vào chủ đề`);
      setShowAdd(false);
      setSearchTerm("");
      await load();
    } catch (e) {
      const msg = e?.response?.data?.message ?? "Thêm thất bại";
      message.error(msg);
    }
  };

  const handleBack = () => {
    if (window.history.length > 1) window.history.back();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spin size="large" />
      </div>
    );
  }

  if (!topic) return null;

  const visiblePassages = passages.filter((p) => p.isActive !== false);

  return (
    <main className="min-h-screen bg-[#fafafc] px-4 py-8 text-slate-900 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 space-y-3">
          <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
            Admin · Topic settings
          </span>
          <div className="flex items-center gap-2 text-sm font-medium text-[#64748b]">
            <button
              onClick={handleBack}
              className="flex items-center gap-1 hover:text-[#6366f1] transition-colors group mr-2"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
              <span>Quay lại</span>
            </button>
            <span className="text-[#94a3b8]">›</span>
            <a href="/admin/topics" className="hover:text-[#6366f1] transition-colors">
              Topics
            </a>
            <span className="text-[#94a3b8]">›</span>
            <span className="text-[#94a3b8]">{topic.nameTopic}</span>
          </div>
          <h1 className="font-heading text-3xl font-black tracking-tight text-[#1e1b4b]">
            {topic.nameTopic}
          </h1>
        </div>

        <div className="space-y-6">
          {/* Rename */}
          <section className="rounded-3xl border-2 border-[#e6e6ed] bg-white p-6 shadow-[0_4px_0_#e6e6ed]">
            <div className="mb-5">
              <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
                Topic settings
              </span>
              <h2 className="font-heading mt-2 text-2xl font-black tracking-tight text-[#1e1b4b]">
                Đổi tên
              </h2>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <label className="min-w-0 flex-1">
                <span className="mb-2 block text-sm font-extrabold text-slate-700">
                  Tên chủ đề
                </span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={100}
                  className="h-12 w-full rounded-2xl border-2 border-[#e6e6ed] bg-white px-4 font-semibold text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                  aria-label="Tên chủ đề"
                />
              </label>
              <button
                type="button"
                onClick={handleRename}
                disabled={savingName || name === topic.nameTopic || !name.trim()}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-indigo-500 px-6 font-extrabold text-white shadow-[0_3px_0_#4338ca] transition hover:bg-indigo-600 active:translate-y-[2px] active:shadow-none disabled:opacity-50"
              >
                {saved ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
                <span>{saved ? "Đã lưu" : savingName ? "Đang lưu..." : "Lưu"}</span>
              </button>
            </div>
          </section>

          {/* Vocab Seeds */}
          <section className="rounded-3xl border-2 border-[#e6e6ed] bg-white p-6 shadow-[0_4px_0_#e6e6ed]">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
                  Vocabulary bank
                </span>
                <h2 className="font-heading mt-2 text-2xl font-black tracking-tight text-[#1e1b4b]">
                  Từ vựng trong chủ đề ({seeds.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAdd(true)}
                className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-2xl border-2 border-indigo-200 bg-indigo-50 px-4 font-extrabold text-indigo-700 transition hover:bg-indigo-100"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Thêm</span>
              </button>
            </div>
            {seeds.length === 0 ? (
              <div className="text-center text-sm text-slate-500 py-6">
                Chưa có từ vựng nào.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {seeds.map((s) => (
                  <div
                    key={s.idSeed}
                    className="flex min-h-[58px] items-center justify-between rounded-2xl border-2 border-[#eef0f5] bg-[#fbfbfd] px-4 transition hover:border-indigo-200 hover:bg-indigo-50/40"
                  >
                    <span className="font-extrabold text-slate-800">{s.word}</span>
                    <Popconfirm
                      title={`Gỡ "${s.word}" khỏi chủ đề?`}
                      onConfirm={() => handleRemoveSeed(s.idSeed)}
                      okText="Gỡ"
                      cancelText="Huỷ"
                      okButtonProps={{ danger: true }}
                    >
                      <button
                        className="rounded-xl p-2 text-red-400 transition hover:bg-red-50 hover:text-red-600"
                        aria-label={`Xóa từ ${s.word}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </Popconfirm>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Cloze Passages */}
          <section className="rounded-3xl border-2 border-[#e6e6ed] bg-white p-6 shadow-[0_4px_0_#e6e6ed]">
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
                  Reading practice
                </span>
                <h2 className="font-heading mt-2 text-2xl font-black tracking-tight text-[#1e1b4b]">
                  Cloze passages ({visiblePassages.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/admin/topics/${idTopic}/passages/new`)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-indigo-500 px-4 font-extrabold text-white shadow-[0_3px_0_#4338ca] transition hover:bg-indigo-600 active:translate-y-[2px] active:shadow-none"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Tạo passage</span>
              </button>
            </div>

            {visiblePassages.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#e6e6ed] px-6 py-14 text-center">
                <span className="mb-4 text-5xl" role="img" aria-label="Hòm thư trống">
                  📭
                </span>
                <h3 className="mb-2 text-xl text-slate-900">
                  Chưa có cloze passage nào
                </h3>
                <p className="mb-6 max-w-sm text-sm leading-6 text-slate-500">
                  Tạo passage đầu tiên cho chủ đề này
                </p>
                <button
                  type="button"
                  onClick={() => navigate(`/admin/topics/${idTopic}/passages/new`)}
                  className="inline-flex h-11 items-center gap-2 rounded-2xl bg-indigo-500 px-5 font-extrabold text-white shadow-[0_3px_0_#4338ca] transition hover:bg-indigo-600 active:translate-y-[2px] active:shadow-none"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Tạo passage</span>
                </button>
              </div>
            ) : (
              <div className="divide-y-2 divide-[#f1f2f6]">
                {visiblePassages.map((passage) => (
                  <div
                    key={passage.idClozePassage}
                    className="flex flex-col gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      {passage.imageUrl ? (
                        <img
                          src={passage.imageUrl}
                          alt={passage.title}
                          className="h-14 w-20 shrink-0 rounded-lg object-cover"
                        />
                      ) : (
                        <div
                          className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-[#eef2ff] text-indigo-500"
                          aria-hidden="true"
                        >
                          <FileText className="h-5 w-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-extrabold text-slate-800">
                          {passage.title}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
                          <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-indigo-700">
                            {passage._count?.blanks ?? "?"} blanks
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-1 ${
                              DIFFICULTY_STYLES[passage.difficulty ?? 1] ?? DIFFICULTY_STYLES[1]
                            }`}
                          >
                            Độ khó {passage.difficulty ?? 1} ·{" "}
                            {DIFFICULTY_LABEL[passage.difficulty ?? 1] ?? "Dễ"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <button
                        type="button"
                        onClick={() =>
                          navigate(`/admin/topics/${idTopic}/passages/${passage.idClozePassage}/edit`)
                        }
                        className="rounded-xl p-2.5 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                        aria-label={`Chỉnh sửa ${passage.title}`}
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <Popconfirm
                        title={`Xoá "${passage.title}"?`}
                        description="Passage sẽ bị ẩn khỏi topic (soft delete)."
                        onConfirm={() => handleDeletePassage(passage.idClozePassage)}
                        okText="Xoá"
                        cancelText="Huỷ"
                        okButtonProps={{ danger: true }}
                      >
                        <button
                          type="button"
                          className="rounded-xl p-2.5 text-red-400 transition hover:bg-red-50 hover:text-red-600"
                          aria-label={`Xóa ${passage.title}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </Popconfirm>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Add seed modal */}
      <Modal
        title="Thêm từ vựng vào chủ đề"
        open={showAdd}
        onCancel={() => {
          setShowAdd(false);
          setSearchTerm("");
        }}
        footer={null}
        width={560}
      >
        <input
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Tìm theo từ vựng (>=2 ký tự)"
          className="w-full p-3 border-2 border-slate-200 rounded-xl focus:border-[#6366f1] outline-none mb-3"
          autoFocus
        />
        {searching ? (
          <div className="text-center py-4">
            <Spin />
          </div>
        ) : searchResults.length === 0 ? (
          <div className="text-sm text-slate-500 py-4 text-center">
            {searchTerm.length < 2
              ? "Gõ ít nhất 2 ký tự để tìm"
              : "Không tìm thấy. Bạn có thể tạo từ mới trong VocabSeed trước."}
          </div>
        ) : (
          <div className="max-h-80 overflow-y-auto space-y-1">
            {searchResults.map((r) => (
              <button
                key={r.idSeed ?? r.id}
                onClick={() => handleAddSeed(r.idSeed ?? r.id, r.word)}
                className="w-full p-3 text-left rounded-xl hover:bg-[#eef2ff] border-2 border-transparent hover:border-[#6366f1]"
              >
                <div className="font-bold text-slate-800">{r.word}</div>
                {r.meaning && (
                  <div className="text-xs text-slate-500 line-clamp-1">{r.meaning}</div>
                )}
              </button>
            ))}
          </div>
        )}
      </Modal>
    </main>
  );
};

export default AdminTopicEdit;