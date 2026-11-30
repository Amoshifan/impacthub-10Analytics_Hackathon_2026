"use client";

import React, { useState } from "react";
import { Send, Bot, User, Loader2, Globe } from "lucide-react";
import { ACTIVE_SDG_CONFIG } from "@/config/sdg";

interface Message {
  role: "assistant" | "user";
  text: string;
}

export default function ChatBox() {
  const defaultLang = ACTIVE_SDG_CONFIG.supportedLanguages.at(0)!;

  const [selectedLang, setSelectedLang] = useState(defaultLang);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: defaultLang.greeting,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLanguageChange = (code: string) => {
    const found = ACTIVE_SDG_CONFIG.supportedLanguages.find(
      (l) => l.code === code
    );
    if (!found) return;
    setSelectedLang(found);
    setMessages([{ role: "assistant", text: found.greeting }]);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userText = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: userText }]);
    setLoading(true);

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "chat",
          message: userText,
          language: selectedLang.label,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text:
            data.reply ||
            "Sorry, I couldn't connect to the SDG knowledge engine right now.",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Network error — please check your connection and try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex flex-col h-135">
      {/* Language Selector Header */}
      <div className="bg-slate-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold">git commit -m "Deploy ImpactHub Track 2 Finance x SDG 12"

          <Globe className="w-4 h-4 text-sky-400" />
          <span>Choose Language:</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ACTIVE_SDG_CONFIG.supportedLanguages.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => handleLanguageChange(lang.code)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                selectedLang.code === lang.code
                  ? "bg-sky-500 text-slate-950"
                  : "bg-slate-800 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {lang.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex items-start gap-2.5 ${
              m.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {m.role === "assistant" && (
              <div className="w-8 h-8 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
            )}

            <div
              className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                m.role === "user"
                  ? "bg-sky-600 text-white"
                  : "bg-white border border-slate-200 text-slate-800"
              }`}
            >
              {m.text}
            </div>

            {m.role === "user" && (
              <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-500 pl-10">
            <Loader2 className="w-4 h-4 animate-spin text-sky-600" />
            Thinking in {selectedLang.label}...
          </div>
        )}
      </div>

      {/* Message Input */}
      <form
        onSubmit={handleSend}
        className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask about local water & sanitation in ${selectedLang.label}...`}
          className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-sky-600 hover:bg-sky-700 text-white px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-1.5 transition"
        >
          <Send className="w-4 h-4" />
          Send
        </button>
      </form>
    </div>
  );
}
