import React from "react";
import { Bot } from "lucide-react";
import { ACTIVE_SDG_CONFIG } from "@/config/sdg";
import ChatBox from "@/components/ai/ChatBox";

export default function AssistantPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-5">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-purple-700 bg-purple-100 px-2.5 py-1 rounded-full">
          {ACTIVE_SDG_CONFIG.code} • 5-Language Civic Advisor
        </span>
        <h1 className="text-2xl font-bold text-slate-900 mt-2 flex items-center gap-2">
          <Bot className="w-6 h-6 text-purple-600" />
          Multilingual SDG Assistant
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Ask questions about clean water access, borehole maintenance, or local sanitation metrics in{" "}
          <strong>English, Nigerian Pidgin, Hausa, Yorùbá, or Igbo</strong>.
        </p>
      </div>

      <ChatBox />
    </div>
  );
}
