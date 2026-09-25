import { Tag } from "antd";

const difficultyLabel = (d) =>
  ({ 1: "Dễ", 2: "Trung bình", 3: "Khó" }[d] ?? "—");
const difficultyColor = (d) =>
  ({ 1: "green", 2: "blue", 3: "red" }[d] ?? "default");

const ClozeListGrid = ({ passages, onSelect }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    {passages.map((p) => (
      <button
        key={p.idClozePassage}
        onClick={() => onSelect(p)}
        className="text-left p-5 bg-white border border-gray-200 rounded-lg hover:shadow-md hover:border-blue-400 transition-all"
      >
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-semibold text-gray-800 line-clamp-2">{p.title}</h3>
          <Tag color={difficultyColor(p.difficulty)}>{difficultyLabel(p.difficulty)}</Tag>
        </div>
        <div className="text-sm text-gray-500">
          {p._count?.blanks ?? 0} chỗ trống
          {p.topic && <> · {p.topic.nameTopic}</>}
        </div>
      </button>
    ))}
  </div>
);

export default ClozeListGrid;
