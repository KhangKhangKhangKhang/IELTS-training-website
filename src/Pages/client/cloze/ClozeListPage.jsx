import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Spin, Select, Empty, message } from "antd";
import { getClozePassagesAPI } from "@/services/apiCloze";
import ClozeListGrid from "@/components/cloze/ClozeListGrid";

const { Option } = Select;

const ClozeListPage = () => {
  const navigate = useNavigate();
  const [passages, setPassages] = useState([]);
  const [difficulty, setDifficulty] = useState(undefined);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const filters = {};
    if (difficulty !== undefined) filters.difficulty = difficulty;
    getClozePassagesAPI(filters)
      .then((data) => setPassages(Array.isArray(data) ? data : data?.data ?? []))
      .catch((err) => {
        message.error(err?.message ?? "Không thể tải danh sách passage");
        setPassages([]);
      })
      .finally(() => setLoading(false));
  }, [difficulty]);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-semibold text-gray-800 mb-2">Luyện Cloze</h1>
      <p className="text-gray-600 mb-6">
        Đọc đoạn văn, điền từ vào chỗ trống, củng cố vốn từ vựng.
      </p>

      <div className="flex gap-3 mb-6">
        <Select
          placeholder="Độ khó"
          allowClear
          style={{ minWidth: 150 }}
          onChange={(v) => setDifficulty(v)}
        >
          <Option value={1}>Dễ</Option>
          <Option value={2}>Trung bình</Option>
          <Option value={3}>Khó</Option>
        </Select>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Spin size="large" />
        </div>
      ) : passages.length === 0 ? (
        <Empty description="Chưa có passage nào" />
      ) : (
        <ClozeListGrid
          passages={passages}
          onSelect={(p) => navigate(`/cloze/${p.idClozePassage}`)}
        />
      )}
    </div>
  );
};

export default ClozeListPage;

