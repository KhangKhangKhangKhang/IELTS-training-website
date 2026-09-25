const ClozeAttemptSummary = ({ correct, total }) => {
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
  const color =
    pct >= 70 ? "text-green-600" : pct >= 50 ? "text-orange-500" : "text-red-500";
  return (
    <div className={`mb-6 text-lg font-medium ${color}`}>
      Bạn đúng {correct}/{total} chỗ ({pct}%)
    </div>
  );
};

export default ClozeAttemptSummary;
