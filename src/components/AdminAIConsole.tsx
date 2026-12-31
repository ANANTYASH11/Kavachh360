"use client";

import { useEffect, useState } from "react";
import { Bot, Check, Sparkles, X } from "lucide-react";

interface DraftRow {
  id: string;
  type: string;
  status: string;
  contentJson: { title?: string; body?: string };
  createdAt: string;
}

export function AdminAIConsole() {
  const [question, setQuestion] = useState("Which cameras are due back this week?");
  const [answer, setAnswer] = useState<string | null>(null);
  const [queryUsed, setQueryUsed] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [drafts, setDrafts] = useState<DraftRow[]>([]);

  async function loadDrafts() {
    const res = await fetch("/api/ai/drafts");
    if (res.ok) {
      const data = await res.json();
      setDrafts(data.drafts);
    }
  }

  useEffect(() => {
    loadDrafts();
  }, []);

  async function askAssistant(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await fetch("/api/ai/admin-assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question }),
    });
    const data = await res.json();
    setAnswer(data.answer || data.error);
    setQueryUsed(data.queryUsed ?? null);
    setLoading(false);
  }

  async function generateDraft(type: string) {
    await fetch("/api/ai/drafts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type }),
    });
    loadDrafts();
  }

  async function reviewDraft(id: string, status: "APPROVED" | "DISCARDED") {
    await fetch("/api/ai/drafts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    loadDrafts();
  }

  return (
    <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Read-Only Admin Assistant */}
      <div className="lg:col-span-6 border border-[#CBD5E1] bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#050A12]">
            <Bot className="h-4 w-4 text-[#0F2A47]" /> Admin Operations Assistant
          </h2>
          <span className="font-mono text-[10px] uppercase text-[#475569]">
            Read-Only Predefined Queries
          </span>
        </div>

        <form onSubmit={askAssistant} className="mt-4 flex gap-2">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a read-only ops question..."
            className="flex-1 border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={loading}
            className="bg-[#050A12] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0F2A47]"
          >
            {loading ? "Querying..." : "Ask"}
          </button>
        </form>

        <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
          {[
            "Which cameras are due back this week?",
            "Show unpaid invoices",
            "Which units need maintenance?",
          ].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setQuestion(preset)}
              className="border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-0.5 text-[#475569] hover:text-[#050A12]"
            >
              {preset}
            </button>
          ))}
        </div>

        {answer && (
          <div className="mt-4 border border-[#CBD5E1] bg-[#F8FAFC] p-3.5 text-xs">
            {queryUsed && (
              <p className="font-mono text-[10px] text-[#0F2A47] mb-1">
                QUERY: {queryUsed}
              </p>
            )}
            <p className="whitespace-pre-line text-[#050A12]">{answer}</p>
          </div>
        )}
      </div>

      {/* Staff-Reviewed AI Drafts */}
      <div className="lg:col-span-6 border border-[#CBD5E1] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#050A12]">
            <Sparkles className="h-4 w-4 text-[#0F2A47]" /> AI Drafts (Human Review)
          </h2>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => generateDraft("LEAD_SUMMARY")}
              className="border border-[#050A12] px-2 py-1 font-semibold hover:bg-[#050A12] hover:text-white"
            >
              + Lead Summary
            </button>
            <button
              type="button"
              onClick={() => generateDraft("QUOTE_DRAFT")}
              className="border border-[#050A12] px-2 py-1 font-semibold hover:bg-[#050A12] hover:text-white"
            >
              + Quote Draft
            </button>
            <button
              type="button"
              onClick={() => generateDraft("OVERDUE_REMINDER")}
              className="border border-[#050A12] px-2 py-1 font-semibold hover:bg-[#050A12] hover:text-white"
            >
              + Reminder
            </button>
          </div>
        </div>

        <div className="mt-4 max-h-64 overflow-y-auto divide-y divide-[#EFECE6] text-xs">
          {drafts.length === 0 ? (
            <p className="text-[#475569]">
              No drafts generated yet. Click a button above to generate a draft for staff review.
            </p>
          ) : (
            drafts.map((d) => (
              <div key={d.id} className="py-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[#0F2A47]">
                    {d.type} · {d.status}
                  </span>
                  {d.status === "PENDING_REVIEW" && (
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => reviewDraft(d.id, "APPROVED")}
                        className="inline-flex items-center gap-1 border border-emerald-600 px-2 py-0.5 text-emerald-800 hover:bg-emerald-50"
                      >
                        <Check className="h-3 w-3" /> Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewDraft(d.id, "DISCARDED")}
                        className="inline-flex items-center gap-1 border border-red-400 px-2 py-0.5 text-red-700 hover:bg-red-50"
                      >
                        <X className="h-3 w-3" /> Discard
                      </button>
                    </div>
                  )}
                </div>
                <p className="mt-1 font-semibold text-[#050A12]">
                  {d.contentJson?.title}
                </p>
                <p className="mt-0.5 text-[#475569]">{d.contentJson?.body}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
