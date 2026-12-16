import React from "react";

/**
 * Segmented control used in the cloze list header filter.
 *
 * Props:
 *   - options: [{ label, value }]
 *   - value: currently selected value
 *   - onChange(value): callback
 *   - size: "sm" | "md"
 *   - className: extra class names for the outer container
 */
const SegmentedToggle = ({ options, value, onChange, size = "md", className = "" }) => {
  const containerClasses = size === "sm" ? "p-1 h-10" : "p-1.5 h-12";
  const textClasses = size === "sm" ? "text-xs" : "text-sm";
  return (
    <div
      className={`relative inline-flex bg-slate-100 rounded-2xl border border-slate-200/50 shadow-inner ${containerClasses} ${className}`}
      role="group"
    >
      <div className="flex w-full gap-1">
        {options.map((option) => {
          const isActive = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              aria-pressed={isActive}
              className={`flex-1 px-4 rounded-xl font-bold transition-all duration-200 whitespace-nowrap ${textClasses} ${
                isActive
                  ? "bg-white text-primary shadow-sm ring-1 ring-black/5"
                  : "text-slate-500 hover:text-slate-700 hover:bg-white/50"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default SegmentedToggle;
