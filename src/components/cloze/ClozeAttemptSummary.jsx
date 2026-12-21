import { CheckCircleTwoTone, CloseCircleTwoTone } from "@ant-design/icons";
import VocabImage from "@/components/Vocab/VocabImage";

/**
 * MagicPath-styled result panel shown after submitClozeAttemptAPI returns.
 *
 * Props:
 *   - result: BE payload — typically `{ score, total, results: [{idClozeBlank, isCorrect, correctAnswer}], ... }`
 *   - passageTitle: optional string shown in the header.
 *   - onPlayAgain(): remount the panel with a new attempt.
 *   - onBackToList(): return to launcher / finish state.
 */
const ClozeAttemptSummary = ({
  result,
  passageTitle,
  onPlayAgain,
  onBackToList,
}) => {
  const results = Array.isArray(result?.results) ? result.results : [];
  const correct = results.filter((r) => r.isCorrect).length;
  const total = results.length || result?.total || 0;
  const pct = total > 0 ? Math.round((correct / total) * 100) : 0;

  const ringColor =
    pct >= 70 ? "text-emerald-500" : pct >= 50 ? "text-amber-500" : "text-red-500";
  const subtitle =
    pct >= 70 ? "Làm tốt lắm!" : pct >= 50 ? "Cần luyện thêm" : "Thử lại nhé!";

  return (
    <div className="space-y-5 rounded-3xl border-2 border-[#e6e6ed] bg-white p-6 shadow-[0_4px_0_#e6e6ed]">
      <header className="space-y-2">
        <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
          Kết quả
        </span>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h3 className="font-heading text-2xl font-black tracking-tight text-[#1e1b4b]">
              {passageTitle || "Hoàn thành"}
            </h3>
            <p className="text-sm text-[#64748b]">{subtitle}</p>
          </div>
          <div className="flex flex-col items-center">
            <div className={`font-heading text-4xl font-black tracking-tight ${ringColor}`}>
              {pct}%
            </div>
            <div className="text-xs font-bold text-[#64748b]">
              {correct}/{total} đúng
            </div>
          </div>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-[#e2e8f0]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#6366f1] to-[#a855f7] transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </header>

      {results.length > 0 && (
        <ul className="divide-y-2 divide-[#f1f2f6]">
          {results.map((r, idx) => (
            <li
              key={r.idClozeBlank ?? idx}
              className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
            >
              {r.isCorrect ? (
                <CheckCircleTwoTone twoToneColor="#52c41a" />
              ) : (
                <CloseCircleTwoTone twoToneColor="#ff4d4f" />
              )}
              <VocabImage
                src={r.imageUrl}
                word={r.correctAnswer || r.userAnswer}
                size="sm"
              />
              <div className="flex-1 min-w-0 text-sm">
                <div>
                  <span className="text-[#64748b]">Ô {idx + 1}: </span>
                  <span
                    className={
                      r.isCorrect
                        ? "font-extrabold text-emerald-700"
                        : "font-extrabold text-red-700 line-through"
                    }
                  >
                    {r.userAnswer || "(bỏ trống)"}
                  </span>
                  {!r.isCorrect && r.correctAnswer && (
                    <span className="ml-2 text-[#64748b]">
                      → đáp án:{" "}
                      <span className="font-extrabold text-[#1e1b4b]">
                        {r.correctAnswer}
                      </span>
                    </span>
                  )}
                </div>
                {r.meaning && (
                  <p className="text-xs text-[#64748b] mt-0.5 truncate">
                    {r.meaning}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <footer className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={onBackToList}
          className="rounded-2xl px-4 py-2.5 text-sm font-extrabold text-[#64748b] transition hover:bg-[#f1f5f9] hover:text-[#1e1b4b]"
        >
          Quay lại
        </button>
        {onPlayAgain && (
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#6366f1] px-5 py-3 text-sm font-extrabold text-white shadow-[0_3px_0_#4338ca] transition hover:bg-[#4f46e5] active:translate-y-[2px] active:shadow-none"
          >
            Làm lại
          </button>
        )}
      </footer>
    </div>
  );
};

export default ClozeAttemptSummary;