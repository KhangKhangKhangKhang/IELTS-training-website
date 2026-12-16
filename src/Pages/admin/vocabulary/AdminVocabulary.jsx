import React, { useState } from "react";
import { BookText, Library, Sparkles } from "lucide-react";
import ClozeManager from "@/components/cloze/ClozeManager";
import VocabPoolManager from "@/components/vocab-pool/VocabPoolManager";

const AdminVocabulary = () => {
  const [tab, setTab] = useState("cloze");

  return (
    <div className="min-h-screen w-full bg-[#fafafc] p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Top Header Card */}
        <header className="bg-white rounded-3xl border-2 border-[#e6e6ed] shadow-[0_3px_0_#e6e6ed] p-5 md:p-6 flex items-center justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
              <Sparkles size={12} className="text-[#6366f1]" />
              Quản trị viên · Quản lý Từ vựng & Cloze Test
            </span>
            <h1
              className="text-2xl md:text-3xl font-black text-[#1e1b4b] tracking-tight mt-1.5"
              style={{ fontFamily: "Nunito" }}
            >
              Quản lý Từ vựng & Bài tập Cloze
            </h1>
            <p className="text-xs sm:text-sm text-[#64748b] mt-1">
              Biên soạn bài tập đọc hiểu điền khuyết (Cloze Test) và quản lý kho từ vựng tập trung (Vocabulary Pool).
            </p>
          </div>

          {/* Styled Segmented Tabs */}
          <div className="flex items-center gap-1.5 p-1.5 bg-slate-100 rounded-2xl border border-slate-200/70 shadow-inner">
            <button
              type="button"
              onClick={() => setTab("cloze")}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-heading text-sm font-extrabold transition-all duration-200 ${
                tab === "cloze"
                  ? "bg-white text-[#4338ca] shadow-[0_2px_4px_rgba(0,0,0,0.06)] ring-1 ring-slate-200/60"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
              }`}
            >
              <BookText
                size={17}
                className={tab === "cloze" ? "text-[#6366f1]" : "text-slate-400"}
              />
              Bài tập Cloze Test
            </button>
            <button
              type="button"
              onClick={() => setTab("vocab")}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-heading text-sm font-extrabold transition-all duration-200 ${
                tab === "vocab"
                  ? "bg-white text-[#4338ca] shadow-[0_2px_4px_rgba(0,0,0,0.06)] ring-1 ring-slate-200/60"
                  : "text-slate-600 hover:text-slate-900 hover:bg-white/50"
              }`}
            >
              <Library
                size={17}
                className={tab === "vocab" ? "text-[#6366f1]" : "text-slate-400"}
              />
              Kho từ vựng (Vocab Pool)
            </button>
          </div>
        </header>

        {/* Tab Content */}
        <main>
          {tab === "cloze" ? (
            <ClozeManager embedded={true} />
          ) : (
            <VocabPoolManager embedded={true} />
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminVocabulary;
