// components/landingPage/landingSections.jsx
// Reusable section components for the landing page with full-page Framer Motion polish.
// Design language: playful "stacked shadow" buttons + light paper background.
import React from "react";
import { AnimatePresence, motion as Motion } from "framer-motion";
import { useNavigate } from "react-router";

const VIEWPORT_REVEAL = { once: true, amount: 0.12 };
const EASE_SPRING = [0.22, 1, 0.36, 1];

/* --------------------------- StackedButton --------------------------- */
export const StackedButton = ({
  children,
  tone = "indigo",
  size = "md",
  onClick,
  type = "button",
  className = "",
}) => {
  const styles = {
    indigo:
      "bg-[#6366f1] text-white shadow-[0_5px_0_#4338ca] hover:brightness-110",
    cyan: "bg-[#06b6d4] text-white shadow-[0_5px_0_#0891b2] hover:brightness-110",
    coral:
      "bg-[#fb7185] text-white shadow-[0_5px_0_#e11d48] hover:brightness-110",
    amber:
      "bg-[#f59e0b] text-white shadow-[0_5px_0_#b45309] hover:brightness-110",
    ghost:
      "bg-white text-[#6366f1] border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] hover:border-[#6366f1]",
  };
  const sz =
    size === "sm"
      ? "px-3 py-1.5 text-xs"
      : size === "lg"
      ? "px-8 py-4 text-base"
      : "px-5 py-2.5 text-sm";
  return (
    <Motion.button
      type={type}
      onClick={onClick}
      whileHover={{ y: -2, scale: 1.02 }}
      whileTap={{ y: 2, scale: 0.98 }}
      transition={{ type: "spring", stiffness: 450, damping: 24 }}
      className={`${styles[tone]} ${sz} font-extrabold uppercase tracking-wide rounded-2xl active:shadow-[0_2px_0] transition-colors cursor-pointer ${className}`}
    >
      {children}
    </Motion.button>
  );
};

/* ------------------------- Feature Mini Visuals ------------------------- */
const FeatureLiveMini = ({ kind }) => {
  if (kind === "reading") {
    return (
      <div className="mt-4 rounded-2xl bg-[#f8f9ff] border border-[#e0e7ff] px-3 py-2 text-[11px] text-[#475569] overflow-hidden relative">
        <div className="flex items-center justify-between font-bold text-[#4338ca] mb-1">
          <span>Passage 1 · Q1–13</span>
          <span className="text-[#10b981]">✓ Giải thích</span>
        </div>
        <div className="relative h-2 rounded-full bg-[#e0e7ff] overflow-hidden">
          <Motion.div
            animate={{ x: ["-40%", "140%"] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
            className="w-1/2 h-full rounded-full bg-gradient-to-r from-[#6366f1] to-[#a855f7]"
          />
        </div>
      </div>
    );
  }

  if (kind === "listening") {
    const bars = [10, 18, 12, 22, 15, 20, 11];
    return (
      <div className="mt-4 rounded-2xl bg-[#ecfeff] border border-[#cffafe] px-3 py-2 flex items-center justify-between">
        <span className="text-[11px] font-extrabold text-[#0e7490]">
          Section 1–4 · 1.0x
        </span>
        <div className="flex items-center gap-1 h-5">
          {bars.map((h, i) => (
            <Motion.span
              key={i}
              animate={{ scaleY: [0.35, 1, 0.45, 0.9, 0.35] }}
              transition={{
                duration: 1.2 + (i % 3) * 0.25,
                repeat: Infinity,
                delay: i * 0.08,
                ease: "easeInOut",
              }}
              style={{ height: `${h}px` }}
              className="w-1 rounded-full bg-[#06b6d4] origin-center"
            />
          ))}
        </div>
      </div>
    );
  }

  if (kind === "writing") {
    return (
      <div className="mt-4 rounded-2xl bg-[#fff7ed] border border-[#fed7aa] px-3 py-2">
        <div className="flex items-center justify-between text-[11px] font-extrabold text-[#c2410c] mb-1">
          <span>AI Score · 4 tiêu chí</span>
          <Motion.span
            animate={{ scale: [1, 1.12, 1] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
            className="px-1.5 py-0.5 rounded-md bg-[#fb7185] text-white text-[10px]"
          >
            Band 7.5
          </Motion.span>
        </div>
        <div className="h-2 rounded-full bg-[#ffedd5] overflow-hidden">
          <Motion.div
            animate={{ width: ["62%", "84%", "76%", "84%"] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
            className="h-full rounded-full bg-gradient-to-r from-[#fb7185] to-[#f59e0b]"
          />
        </div>
      </div>
    );
  }

  // speaking
  return (
    <div className="mt-4 rounded-2xl bg-[#fdf2f8] border border-[#fbcfe8] px-3 py-2 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="relative flex h-3 w-3">
          <Motion.span
            animate={{ scale: [1, 2.1], opacity: [0.75, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
            className="absolute inline-flex h-full w-full rounded-full bg-[#ec4899]"
          />
          <span className="relative inline-flex rounded-full h-3 w-3 bg-[#ec4899]" />
        </span>
        <span className="text-[11px] font-extrabold text-[#be185d]">
          AI Examiner Live
        </span>
      </div>
      <span className="text-[11px] font-black text-[#a855f7]">Pron 8.0</span>
    </div>
  );
};

/* ----------------------------- FeatureCard ----------------------------- */
export const FeatureCard = ({ icon, title, desc, gradient, kind, index = 0 }) => {
  return (
    <Motion.div
      initial={{ opacity: 0, y: 40, scale: 0.94 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={VIEWPORT_REVEAL}
      transition={{ duration: 0.55, delay: index * 0.09, ease: EASE_SPRING }}
      whileHover={{ y: -8, scale: 1.015 }}
      className="group relative bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-6 hover:shadow-[0_10px_0_#d8daf5,0_16px_32px_rgba(99,102,241,0.12)] hover:border-[#6366f1]/50 transition-all flex flex-col justify-between overflow-hidden"
    >
      <div>
        <Motion.div
          animate={{ y: [0, -4, 0] }}
          transition={{
            duration: 3.2 + index * 0.4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className={`w-14 h-14 rounded-2xl ${gradient} shadow-[0_3px_0_rgba(0,0,0,0.15)] flex items-center justify-center text-2xl mb-4 group-hover:scale-110 group-hover:-rotate-6 transition-transform`}
        >
          {icon}
        </Motion.div>
        <h3
          className="text-lg font-black text-[#1e1b4b] mb-2 group-hover:text-[#4338ca] transition-colors"
          style={{ fontFamily: "Nunito" }}
        >
          {title}
        </h3>
        <p className="text-sm text-[#64748b] leading-relaxed">{desc}</p>
      </div>

      {kind && <FeatureLiveMini kind={kind} />}
    </Motion.div>
  );
};

/* ----------------------------- Testimonial ----------------------------- */
export const Testimonial = ({
  name,
  fromBand,
  band,
  avatar,
  text,
  color,
  index = 0,
}) => {
  return (
    <Motion.div
      initial={{ opacity: 0, y: 40, scale: 0.94 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={VIEWPORT_REVEAL}
      transition={{ duration: 0.55, delay: index * 0.12, ease: EASE_SPRING }}
      whileHover={{ y: -8, scale: 1.015 }}
      className="group relative bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] hover:shadow-[0_10px_0_#d8daf5,0_16px_32px_rgba(99,102,241,0.12)] hover:border-[#6366f1]/45 p-6 transition-all flex flex-col justify-between overflow-hidden"
    >
      <div className="pointer-events-none absolute -top-2 right-4 text-7xl font-black text-[#eef2ff] select-none group-hover:text-[#e0e7ff] transition-colors">
        “
      </div>

      <div className="relative">
        <div className="flex items-center gap-3 mb-4">
          <Motion.div
            animate={{ rotate: [0, -3, 3, 0] }}
            transition={{
              duration: 4.5 + index * 0.7,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            className={`w-12 h-12 rounded-2xl ${color} flex items-center justify-center text-2xl shadow-[0_3px_0_rgba(0,0,0,0.15)] group-hover:scale-110 transition-transform`}
          >
            {avatar}
          </Motion.div>
          <div>
            <div className="font-extrabold text-[#1e1b4b]">{name}</div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#4338ca] bg-[#eef2ff] px-2.5 py-0.5 rounded-full mt-0.5">
              {fromBand && (
                <>
                  <span className="text-[#64748b]">{fromBand}</span>
                  <Motion.span
                    animate={{ x: [0, 3, 0] }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                    className="text-[#6366f1]"
                  >
                    →
                  </Motion.span>
                </>
              )}
              <span>⭐ Band {band}</span>
            </div>
          </div>
        </div>
        <p className="text-sm text-[#334155] leading-relaxed">“{text}”</p>
      </div>

      <div className="relative mt-5 pt-3 border-t border-[#f1f1f6] flex items-center justify-between text-[11px] font-bold">
        <div className="flex items-center gap-0.5 text-[#f59e0b]">
          {[0, 1, 2, 3, 4].map((starIdx) => (
            <Motion.span
              key={starIdx}
              initial={{ opacity: 0, scale: 0.4 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={VIEWPORT_REVEAL}
              transition={{
                type: "spring",
                stiffness: 420,
                damping: 16,
                delay: 0.2 + index * 0.08 + starIdx * 0.05,
              }}
            >
              ★
            </Motion.span>
          ))}
        </div>
        <span className="text-[#10b981]">✓ Học viên đã xác thực</span>
      </div>
    </Motion.div>
  );
};

/* ----------------------------- PricingCard ----------------------------- */
export const PricingCard = ({
  tier,
  price,
  subPrice,
  badge,
  features,
  highlight,
  index = 0,
}) => {
  const navigate = useNavigate();
  return (
    <Motion.div
      initial={{ opacity: 0, y: 42, scale: 0.94 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={VIEWPORT_REVEAL}
      transition={{ duration: 0.55, delay: index * 0.11, ease: EASE_SPRING }}
      whileHover={{ y: highlight ? -10 : -6 }}
      className={`relative rounded-3xl border-2 p-7 transition-shadow ${
        highlight
          ? "bg-gradient-to-br from-[#1e1b4b] via-[#312e81] to-[#4338ca] border-[#818cf8] text-white shadow-[0_8px_0_#4338ca,0_20px_45px_rgba(99,102,241,0.32)] md:-mt-3"
          : "bg-white border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] hover:shadow-[0_10px_0_#d8daf5] hover:border-[#6366f1]/45"
      }`}
    >
      {/* Sweeping light sheen on highlighted Pro card */}
      {highlight && (
        <div className="pointer-events-none absolute inset-0 rounded-3xl overflow-hidden">
          <Motion.div
            animate={{ x: ["-130%", "230%"] }}
            transition={{
              duration: 3.6,
              repeat: Infinity,
              repeatDelay: 2.2,
              ease: "easeInOut",
            }}
            className="w-1/2 h-full bg-gradient-to-r from-transparent via-white/14 to-transparent -skew-x-12"
          />
        </div>
      )}

      {badge && (
        <Motion.div
          animate={{ y: [0, -3, 0], scale: [1, 1.05, 1] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-gradient-to-r from-[#fb7185] to-[#f59e0b] text-white text-[10px] font-extrabold uppercase tracking-wider shadow-[0_2px_0_#be123c] whitespace-nowrap z-10"
        >
          ✨ {badge}
        </Motion.div>
      )}

      <div className="relative">
        <div
          className={`text-xs font-bold uppercase tracking-wider mb-2 ${
            highlight ? "opacity-90" : "text-[#6366f1]"
          }`}
        >
          {tier}
        </div>
        <div className="flex items-baseline gap-1.5 mb-1 min-h-[44px]">
          <AnimatePresence mode="wait">
            <Motion.span
              key={price}
              initial={{ opacity: 0, y: -12, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.92 }}
              transition={{ duration: 0.24, ease: EASE_SPRING }}
              className={`text-4xl font-black inline-block ${
                highlight ? "" : "text-[#1e1b4b]"
              }`}
              style={{ fontFamily: "Nunito" }}
            >
              {price}
            </Motion.span>
          </AnimatePresence>
          <span
            className={`text-sm font-bold ${
              highlight ? "opacity-80" : "text-[#64748b]"
            }`}
          >
            / tháng
          </span>
        </div>
        <div
          className={`text-xs font-semibold mb-5 min-h-[18px] ${
            highlight ? "text-[#c7d2fe]" : "text-[#10b981]"
          }`}
        >
          {subPrice || "\u00A0"}
        </div>

        <ul className="space-y-2.5 mb-6">
          {features.map((f, i) => (
            <Motion.li
              key={i}
              initial={{ opacity: 0, x: -10 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={VIEWPORT_REVEAL}
              transition={{
                duration: 0.32,
                delay: 0.1 + index * 0.06 + i * 0.05,
                ease: EASE_SPRING,
              }}
              className={`flex items-start gap-2 text-sm ${
                highlight ? "" : "text-[#1e1b4b]"
              }`}
            >
              <span
                className={`flex-none w-5 h-5 rounded-md flex items-center justify-center text-xs ${
                  highlight ? "bg-white/20" : "bg-[#10b981] text-white"
                }`}
              >
                ✓
              </span>
              <span>{f}</span>
            </Motion.li>
          ))}
        </ul>

        <Motion.button
          type="button"
          whileHover={{ y: -2, scale: 1.02 }}
          whileTap={{ y: 2, scale: 0.98 }}
          transition={{ type: "spring", stiffness: 450, damping: 24 }}
          onClick={() => navigate("/signup")}
          className={`w-full py-3 rounded-2xl font-extrabold uppercase tracking-wide text-sm transition-colors cursor-pointer ${
            highlight
              ? "bg-white text-[#4338ca] shadow-[0_4px_0_rgba(0,0,0,0.25)] hover:bg-[#eef2ff]"
              : "bg-[#6366f1] text-white shadow-[0_4px_0_#4338ca] hover:brightness-110"
          }`}
        >
          Bắt đầu
        </Motion.button>
      </div>
    </Motion.div>
  );
};
