import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, History } from "lucide-react";
import TestHistoryPanel from "@/components/test/TestHistoryPanel";

const TestHistoryPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen w-full bg-[#fafafc] py-6 px-4 sm:px-6">
      <main className="max-w-7xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#6366f1]">
              <History className="h-3.5 w-3.5" />
              Lịch sử luyện thi
            </div>
            <h1
              className="text-2xl sm:text-3xl font-black text-[#1e1b4b]"
              style={{ fontFamily: "Nunito, sans-serif" }}
            >
              Lịch sử làm bài của bạn
            </h1>
          </div>
          <button
            type="button"
            onClick={() => navigate("/test")}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-white border-2 border-[#e6e6ed] text-xs font-extrabold text-[#475569] hover:border-[#6366f1] hover:text-[#4338ca] transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Về kho đề thi
          </button>
        </div>

        <TestHistoryPanel onExploreTests={() => navigate("/test")} />
      </main>
    </div>
  );
};

export default TestHistoryPage;
