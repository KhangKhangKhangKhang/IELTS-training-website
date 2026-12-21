import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Spin, message, Popconfirm } from "antd";
import { Plus, Trash2, Edit2, ChevronRight, BookOpen } from "lucide-react";
import {
  getAdminTopicsAPI,
  createAdminTopicAPI,
  deleteAdminTopicAPI,
} from "@/services/apiTopic";

const AdminTopicList = () => {
  const navigate = useNavigate();
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const list = await getAdminTopicsAPI();
      setTopics(Array.isArray(list) ? list : []);
    } catch {
      message.error("Không thể tải danh sách chủ đề");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async () => {
    const name = newName.trim();
    if (!name) return;
    setCreating(true);
    try {
      await createAdminTopicAPI(name);
      setNewName("");
      message.success(`Đã tạo chủ đề "${name}"`);
      await load();
    } catch (e) {
      const msg = e?.response?.data?.message ?? "Tạo thất bại";
      message.error(msg);
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (idTopic, name) => {
    try {
      const res = await deleteAdminTopicAPI(idTopic);
      const orphans = res?.orphanClozePassages ?? 0;
      message.success(
        `Đã xoá "${name}"` +
          (orphans > 0 ? ` (${orphans} bài điền từ sẽ không còn gắn chủ đề)` : ""),
      );
      await load();
    } catch {
      message.error("Xoá thất bại");
    }
  };

  const defaults = useMemo(() => topics.filter((t) => t.isDefault), [topics]);
  const userTopics = useMemo(() => topics.filter((t) => !t.isDefault), [topics]);

  return (
    <div className="min-h-screen bg-[#fafafc] p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        <header className="space-y-1">
          <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
            Admin · Topics
          </span>
          <h1 className="font-heading text-2xl font-black tracking-tight text-[#1e1b4b] mt-2">
            Quản lý chủ đề
          </h1>
          <p className="text-sm text-[#64748b] mt-1">
            Tạo chủ đề mặc định cho tất cả user, hoặc xem các chủ đề do user tạo.
          </p>
        </header>

        {/* Create form */}
        <div className="rounded-3xl border-2 border-[#e6e6ed] bg-white p-5 shadow-[0_4px_0_#e6e6ed]">
          <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca] mb-3">
            Tạo chủ đề mặc định mới
          </span>
          <div className="flex gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleCreate()}
              placeholder="Tên chủ đề (vd: Crime, Cooking)"
              maxLength={100}
              className="flex-1 min-w-0 rounded-2xl border-2 border-[#e6e6ed] bg-white p-3 outline-none transition focus:border-[#6366f1] focus:shadow-[0_0_0_4px_rgba(99,102,241,0.12)]"
            />
            <button
              onClick={handleCreate}
              disabled={creating || !newName.trim()}
              className="inline-flex items-center gap-1 rounded-2xl bg-[#6366f1] px-5 py-3 text-sm font-extrabold uppercase tracking-wide text-white shadow-[0_3px_0_#4338ca] transition hover:bg-[#4f46e5] active:translate-y-[2px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus size={16} aria-hidden="true" />
              Tạo
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <Spin size="large" />
          </div>
        ) : (
          <>
            <Section title="📚 Chủ đề mặc định" topics={defaults} onEdit={(t) => navigate(`/admin/topics/${t.idTopic}`)} onDelete={handleDelete} />
            <Section title="📂 Chủ đề của user" topics={userTopics} onEdit={(t) => navigate(`/admin/topics/${t.idTopic}`)} onDelete={handleDelete} />
          </>
        )}
      </div>
    </div>
  );
};

const Section = ({ title, topics, onEdit, onDelete }) => (
  <section className="space-y-3">
    <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
      {title} <span className="text-[#94a3b8]">({topics.length})</span>
    </span>
    {topics.length === 0 ? (
      <div className="rounded-3xl border-2 border-[#e6e6ed] bg-white p-6 text-center text-sm text-[#64748b]">
        Chưa có chủ đề nào.
      </div>
    ) : (
      <div className="grid gap-2">
        {topics.map((t) => (
          <div
            key={t.idTopic}
            className="flex items-center gap-4 rounded-3xl border-2 border-[#e6e6ed] bg-white p-4 shadow-[0_4px_0_#e6e6ed] transition-all hover:-translate-y-0.5 hover:shadow-md"
          >
            <BookOpen size={20} className="text-[#6366f1]" />
            <div className="flex-1 min-w-0">
              <div className="font-heading truncate text-base font-extrabold text-[#1e1b4b]">
                {t.nameTopic}
              </div>
              <div className="text-xs text-[#64748b]">
                {t.vocabSeedCount} từ · {t.clozePassageCount} cloze
              </div>
            </div>
            <button
              onClick={() => onEdit(t)}
              className="rounded-xl p-2 text-slate-500 transition hover:bg-indigo-50 hover:text-[#4338ca]"
              aria-label="Sửa"
            >
              <Edit2 size={16} />
            </button>
            <Popconfirm
              title={`Xoá "${t.nameTopic}"?`}
              description={
                t.clozePassageCount > 0
                  ? `${t.clozePassageCount} bài điền từ sẽ mất liên kết chủ đề`
                  : "Hành động này không thể hoàn tác"
              }
              onConfirm={() => onDelete(t.idTopic, t.nameTopic)}
              okText="Xoá"
              cancelText="Huỷ"
              okButtonProps={{ danger: true }}
            >
              <button
                className="rounded-xl p-2 text-red-500 transition hover:bg-red-50"
                aria-label="Xoá"
              >
                <Trash2 size={16} />
              </button>
            </Popconfirm>
            <ChevronRight size={16} className="text-[#94a3b8]" />
          </div>
        ))}
      </div>
    )}
  </section>
);

export default AdminTopicList;
