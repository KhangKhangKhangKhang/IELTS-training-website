import { CheckCircleTwoTone, CloseCircleTwoTone } from "@ant-design/icons";

const ClozeBlankInput = ({ blank, value, result, disabled, onChange }) => {
  const showFeedback = disabled && result;
  const correct = result?.isCorrect;

  const borderClass = showFeedback
    ? correct
      ? "border-green-500 bg-green-50"
      : "border-red-500 bg-red-50"
    : "border-gray-300 focus:border-blue-500";

  return (
    <span className="inline-flex items-center align-baseline mx-1">
      <input
        type="text"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder="___"
        className={`px-2 py-1 border-b-2 ${borderClass} rounded outline-none text-center transition-colors`}
        style={{ width: "8rem" }}
        aria-label={`Blank ${blank.position}`}
      />
      {showFeedback &&
        (correct ? (
          <CheckCircleTwoTone twoToneColor="#52c41a" className="ml-1" />
        ) : (
          <CloseCircleTwoTone twoToneColor="#ff4d4f" className="ml-1" />
        ))}
      {showFeedback && !correct && result.correctAnswer && (
        <span className="ml-2 text-sm text-gray-500">→ {result.correctAnswer}</span>
      )}
    </span>
  );
};

export default ClozeBlankInput;
