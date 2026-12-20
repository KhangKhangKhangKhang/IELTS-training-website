import React, { useEffect } from "react";
import { X } from "lucide-react";

const WIDTH_CLASS = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-xl",
  xl: "max-w-3xl",
  "2xl": "max-w-4xl",
};

const TONE_HEADER = {
  indigo: "from-[#6366f1] via-[#7c3aed] to-[#a855f7] text-white",
  amber: "from-[#f59e0b] via-[#f97316] to-[#fb7185] text-white",
  rose: "from-[#f43f5e] to-[#e11d48] text-white",
  emerald: "from-[#10b981] to-[#059669] text-white",
  light: "from-[#eef2ff] to-white text-[#1e1b4b] border-b-2 border-[#e6e6ed]",
};

export function AppModal({
  open,
  onClose,
  title,
  subtitle,
  icon,
  tone = "indigo",
  size = "md",
  children,
  footer,
  closeOnBackdrop = true,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isLightHeader = tone === "light";

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`w-full ${WIDTH_CLASS[size] || WIDTH_CLASS.md} max-h-[90vh] flex flex-col bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_20px_50px_rgba(30,27,75,0.22)] overflow-hidden text-[#1e1b4b] [color-scheme:light]`}
      >
        {(title || onClose) && (
          <div
            className={`px-6 py-4 bg-gradient-to-r ${TONE_HEADER[tone] || TONE_HEADER.indigo} flex items-start justify-between gap-3 shrink-0`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {icon && (
                <div
                  className={`h-10 w-10 rounded-2xl flex items-center justify-center text-xl shrink-0 ${
                    isLightHeader ? "bg-white border-2 border-[#e6e6ed]" : "bg-white/20 backdrop-blur"
                  }`}
                >
                  {icon}
                </div>
              )}
              <div className="min-w-0">
                {title && (
                  <h2
                    className="text-lg font-black leading-snug truncate"
                    style={{ fontFamily: "Nunito, sans-serif" }}
                  >
                    {title}
                  </h2>
                )}
                {subtitle && (
                  <p className={`text-xs mt-0.5 ${isLightHeader ? "text-[#64748b]" : "text-white/85"}`}>
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng hộp thoại"
                className={`h-8 w-8 rounded-xl flex items-center justify-center transition shrink-0 ${
                  isLightHeader
                    ? "text-slate-500 hover:bg-slate-200/70"
                    : "text-white/85 hover:bg-white/20"
                }`}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        <div className="p-6 overflow-y-auto flex-1">{children}</div>

        {footer && (
          <div className="px-6 py-4 bg-[#fafafc] border-t-2 border-[#e6e6ed] flex flex-wrap items-center justify-end gap-2.5 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export default AppModal;
