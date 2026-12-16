import { CheckCircleTwoTone, CloseCircleTwoTone } from "@ant-design/icons";

/**
 * Per-blank control.
 *
 *  - Disabled + result: shows `<input>` with feedback (green/red border, icon,
 *    optional correctAnswer reveal).
 *  - Disabled without result: shows static text (legacy).
 *  - Interactive (canClear): shows a `<button>` placeholder.
 *      - Empty  → "___" hint.
 *      - Filled → the placed word; click to clear (returns chip to bank).
 *
 * Props:
 *   - blank: { idClozeBlank, position, ... }
 *   - value: current string
 *   - result: optional { isCorrect, correctAnswer }
 *   - disabled: when true, freeze the input
 *   - canClear: when true (and not disabled), show button placeholder
 *   - onChange(value): user typed
 *   - onClear(): user tapped the filled placeholder
 */
const ClozeBlankInput = ({
  blank,
  value,
  result,
  disabled,
  canClear = false,
  onChange,
  onClear,
}) => {
  const showFeedback = disabled && result;
  const correct = result?.isCorrect;

  const borderClass = showFeedback
    ? correct
      ? "border-emerald-500 bg-emerald-50"
      : "border-red-500 bg-red-50"
    : "border-[#6366f1]";

  if (showFeedback) {
    return (
      <span className="inline-flex items-center align-baseline mx-1">
        <span
          className={`inline-flex items-center rounded-xl border-2 px-2.5 py-1 ${borderClass}`}
        >
          <span className="mr-1.5 rounded-lg bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 font-heading text-[11px] font-black text-indigo-700">
            ({blank.position})
          </span>
          <input
            type="text"
            value={value}
            disabled
            placeholder="___"
            className="w-24 border-0 bg-transparent px-1 text-center font-heading text-sm font-extrabold text-[#1e1b4b] outline-none"
            aria-label={`Ô trống ${blank.position}`}
          />
          {correct ? (
            <CheckCircleTwoTone twoToneColor="#52c41a" className="ml-1" />
          ) : (
            <CloseCircleTwoTone twoToneColor="#ff4d4f" className="ml-1" />
          )}
        </span>
        {!correct && result?.correctAnswer && (
          <span className="ml-1.5 text-xs font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-200">
            ✓ {result.correctAnswer}
          </span>
        )}
      </span>
    );
  }

  if (canClear) {
    const has = value && value.trim().length > 0;
    return (
      <span className="inline-flex items-center align-baseline mx-1">
        <button
          type="button"
          onClick={() => (has ? onClear?.() : undefined)}
          disabled={!has}
          aria-label={
            has
              ? `Ô trống ${blank.position} (${value}) — chạm để xoá`
              : `Ô trống ${blank.position} (chưa điền)`
          }
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border-2 text-center transition-all font-heading text-sm font-extrabold ${
            has
              ? "border-emerald-500 text-[#1e1b4b] bg-emerald-50 hover:bg-emerald-100 cursor-pointer shadow-sm"
              : "border-slate-300 text-slate-400 bg-white hover:border-indigo-400 cursor-default"
          }`}
          style={{ minWidth: "8.5rem", minHeight: "2rem" }}
        >
          <span className="rounded-lg bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 text-[11px] font-black text-indigo-700">
            ({blank.position})
          </span>
          <span className="flex-1 text-center truncate">
            {has ? value : "_______"}
          </span>
        </button>
      </span>
    );
  }

  // legacy mode: plain input (used by ClozePassageView mid-fill when no bank)
  return (
    <span className="inline-flex items-center align-baseline mx-1">
      <span
        className={`inline-flex items-center rounded-xl border-2 px-2.5 py-1 ${borderClass} bg-white shadow-sm`}
      >
        <span className="mr-1.5 rounded-lg bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 font-heading text-[11px] font-black text-indigo-700">
          ({blank.position})
        </span>
        <input
          type="text"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder="điền từ..."
          className="w-28 border-0 bg-transparent px-1 text-center font-heading text-sm font-extrabold text-[#1e1b4b] outline-none"
          aria-label={`Ô trống ${blank.position}`}
        />
      </span>
    </span>
  );
};

export default ClozeBlankInput;