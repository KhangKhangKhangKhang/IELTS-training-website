import ClozeBlankInput from "./ClozeBlankInput";
import VocabImage from "@/components/Vocab/VocabImage";

/**
 * Renders a cloze passage split on `{{N}}` placeholders.
 *
 * Props:
 *   - passageText: string with `{{1}}`, `{{2}}` placeholders.
 *   - blanks: array of { idClozeBlank, position, ... } returned by startClozeAttempt.
 *   - answers: { [idClozeBlank]: string } current user input.
 *   - results: optional array of { idClozeBlank, isCorrect, correctAnswer } after submit.
 *   - disabled: when true (post-submit), show feedback.
 *   - bank: array of strings (word bank chips).
 *   - usedWords: Set<string> of words already placed in a blank.
 *   - onChange(id, value): user typed into a blank.
 *   - onClearBlank(id): user clicked a filled blank to clear it.
 *   - onPickWord(word): user clicked a chip from the bank.
 */
const ClozePassageView = ({
  passageText = "",
  blanks = [],
  answers = {},
  results,
  disabled,
  bank = [],
  bankItems = [],
  usedWords = new Set(),
  onChange,
  onClearBlank,
  onPickWord,
}) => {
  const normalizedBankItems =
    Array.isArray(bankItems) && bankItems.length > 0
      ? bankItems
      : bank.map((w) => ({ word: w, imageUrl: null }));
  const parts = (passageText ?? "").split(/(\{\{\s*\d+\s*\}\})/g);
  const resultByBlank = results
    ? Object.fromEntries(results.map((r) => [r.idClozeBlank, r]))
    : {};

  return (
    <div className="space-y-5">
      <p className="text-[15px] leading-9 text-[#334155] font-body">
        {parts.map((part, i) => {
          const match = part.match(/^\{\{\s*(\d+)\s*\}\}$/);
          if (match) {
            const position = parseInt(match[1], 10);
            const blank = blanks.find((b) => b.position === position) || {
              idClozeBlank: `blank-${position}`,
              position,
            };
            return (
              <ClozeBlankInput
                key={`${blank.idClozeBlank}-${i}`}
                blank={blank}
                value={answers[blank.idClozeBlank] ?? ""}
                result={resultByBlank[blank.idClozeBlank]}
                disabled={disabled}
                canClear={!disabled}
                onChange={(v) => onChange?.(blank.idClozeBlank, v)}
                onClear={() => onClearBlank?.(blank.idClozeBlank)}
              />
            );
          }
          return <span key={i}>{part}</span>;
        })}
      </p>

      {bank.length > 0 && !disabled && (
        <div className="border-t-2 border-[#f1f2f6] pt-5">
          <div className="mb-3 flex items-center gap-2">
            <span className="rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
              Word bank
            </span>
            <span className="text-xs text-[#64748b]">
              {usedWords.size}/{bank.length} đã dùng · chạm để điền vào ô trống
            </span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {normalizedBankItems.map((item) => {
              const word = item.word;
              const used = usedWords.has(word);
              const base =
                "inline-flex items-center gap-2 rounded-2xl px-3 py-1.5 text-sm font-extrabold border-2 transition select-none";
              const cls = used
                ? `${base} bg-[#eef2ff] border-[#6366f1] text-[#4338ca] opacity-60 line-through cursor-default pointer-events-none`
                : `${base} bg-white border-[#e6e6ed] text-slate-700 hover:border-[#6366f1] hover:bg-[#fafafc] active:translate-y-[1px]`;
              return (
                <button
                  key={word}
                  type="button"
                  onClick={() => onPickWord?.(word)}
                  className={cls}
                  aria-label={`Word ${word}`}
                  aria-pressed={used}
                >
                  {item.imageUrl && (
                    <VocabImage
                      src={item.imageUrl}
                      word={word}
                      size="xs"
                      showPlaceholder={false}
                    />
                  )}
                  <span>{word}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default ClozePassageView;