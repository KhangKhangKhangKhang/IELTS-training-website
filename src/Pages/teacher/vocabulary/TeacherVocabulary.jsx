import React, { useState } from "react";
import { Tabs } from "antd";
import { BookText, Library } from "lucide-react";
import ClozeManager from "@/components/cloze/ClozeManager";
import VocabPoolManager from "@/components/vocab-pool/VocabPoolManager";

const TeacherVocabulary = () => {
  const [tab, setTab] = useState("cloze");
  return (
    <div className="p-4 sm:p-6">
      <div className="max-w-6xl mx-auto space-y-4">
        <header>
          <span className="inline-block rounded-full bg-[#eef2ff] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#4338ca]">
            Teacher · Vocabulary
          </span>
          <h1 className="font-heading text-2xl font-black tracking-tight text-[#1e1b4b] mt-2">
            Vocabulary
          </h1>
          <p className="mt-1 text-sm text-[#64748b]">
            Manage cloze passages and the underlying vocabulary pool.
          </p>
        </header>
        <Tabs
          activeKey={tab}
          onChange={setTab}
          items={[
            {
              key: "cloze",
              label: (
                <span className="inline-flex items-center gap-2">
                  <BookText size={16} />
                  Cloze
                </span>
              ),
              children: <ClozeManager />,
            },
            {
              key: "vocab",
              label: (
                <span className="inline-flex items-center gap-2">
                  <Library size={16} />
                  Vocab Pool
                </span>
              ),
              children: <VocabPoolManager />,
            },
          ]}
        />
      </div>
    </div>
  );
};

export default TeacherVocabulary;
