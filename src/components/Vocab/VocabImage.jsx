import React, { useState, useEffect } from "react";
import { Image as ImageIcon } from "lucide-react";

const SIZE_MAP = {
  xs: "w-7 h-7 rounded-lg text-[10px]",
  sm: "w-11 h-11 rounded-xl text-xs",
  md: "w-20 h-20 rounded-2xl text-base",
  lg: "w-full h-44 sm:h-48 rounded-2xl text-xl",
};

/**
 * Reusable vocabulary illustration component with graceful fallback
 * (never renders a broken image icon when imageUrl is missing or unreachable).
 */
const VocabImage = ({
  src,
  word = "",
  size = "md",
  className = "",
  showPlaceholder = true,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const sizeCls = SIZE_MAP[size] || SIZE_MAP.md;

  if (!src || failed) {
    if (!showPlaceholder) return null;
    const initial = (word?.trim()?.[0] || "V").toUpperCase();
    return (
      <div
        className={`${sizeCls} bg-gradient-to-br from-indigo-50 via-slate-50 to-indigo-100/70 border border-indigo-200/70 text-indigo-500 flex flex-col items-center justify-center shrink-0 select-none ${className}`}
        aria-hidden="true"
      >
        {size === "xs" || size === "sm" ? (
          <span className="font-black leading-none">{initial}</span>
        ) : (
          <>
            <ImageIcon className="w-5 h-5 opacity-70 mb-1" />
            <span className="text-[11px] font-bold tracking-wide text-indigo-600/80 uppercase px-2 truncate max-w-full">
              {word || "Vocab"}
            </span>
          </>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={word ? `Minh họa từ vựng: ${word}` : "Minh họa từ vựng"}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${sizeCls} object-cover border border-slate-200/80 bg-slate-50 shrink-0 ${className}`}
    />
  );
};

export default VocabImage;
