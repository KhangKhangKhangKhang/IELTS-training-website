import ClozeBlankInput from "./ClozeBlankInput";

const ClozePassageView = ({ passageText, blanks, answers, onChange, results, disabled }) => {
  const parts = passageText.split(/(\{\{\d+\}\})/g);
  const resultByBlank = results
    ? Object.fromEntries(results.map((r) => [r.idClozeBlank, r]))
    : {};

  return (
    <div className="text-lg leading-relaxed text-gray-800 whitespace-pre-wrap">
      {parts.map((part, i) => {
        const match = part.match(/^\{\{(\d+)\}\}$/);
        if (match) {
          const position = parseInt(match[1], 10);
          const blank = blanks.find((b) => b.position === position);
          if (!blank) return null;
          return (
            <ClozeBlankInput
              key={`${blank.idClozeBlank}-${i}`}
              blank={blank}
              value={answers[blank.idClozeBlank] ?? ""}
              result={resultByBlank[blank.idClozeBlank]}
              disabled={disabled}
              onChange={(v) => onChange?.(blank.idClozeBlank, v)}
            />
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </div>
  );
};

export default ClozePassageView;
