"use client";

import { useState } from "react";
import { MessageSquare, Send, UserCheck, X } from "lucide-react";
import { siteConfig } from "@/lib/site-config";
import { KavachhBotIcon } from "@/components/KavachhBotIcon";

interface ChatMsg {
  role: "assistant" | "user";
  text: string;
}

const QUICK_QUESTIONS = [
  "Solar camera without power?",
  "What are monthly prices & packages?",
  "साइट के लिए कैमरा किराए पर चाहिए",
  "ਸਾਈਟ ਲਈ ਕੈਮਰਾ ਕਿਰਾਏ 'ਤੇ ਚਾਹੀਦਾ ਹੈ",
];

export function SiteAssistantWidget({
  externalOpen,
  onClose,
}: {
  externalOpen?: boolean;
  onClose?: () => void;
} = {}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen ?? internalOpen;
  const closeWidget = () => {
    setInternalOpen(false);
    onClose?.();
  };
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "assistant",
      text: `Hi! I'm ${siteConfig.companyName} Assistant. Ask me about cameras, solar poles, site WiFi, packages, or rental terms in English, हिंदी, or ਪੰਜਾਬੀ.`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showHandover, setShowHandover] = useState(false);
  const [handoverDone, setHandoverDone] = useState(false);
  const [leadForm, setLeadForm] = useState({
    name: "",
    phone: "",
    city: siteConfig.city,
    siteType: "Construction Site",
    dpdpConsent: false,
  });

  async function submitQuestion(text: string) {
    if (!text.trim() || loading) return;
    setErrorMsg(null);
    setMessages((prev) => [...prev, { role: "user", text: text.trim() }]);
    setLoading(true);

    try {
      const res = await fetch("/api/ai/site-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to reach assistant right now.");
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", text: data.reply || "Unable to reply." },
        ]);
      }
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput("");
    void submitQuestion(text);
  }

  async function submitHandover(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const lastUserMsg =
        [...messages].reverse().find((m) => m.role === "user")?.text ??
        "Site Assistant handover request";
      const res = await fetch("/api/ai/site-assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: lastUserMsg.slice(0, 450),
          leadCapture: leadForm,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not save your details.");
      } else {
        setMessages((prev) => [...prev, { role: "assistant", text: data.reply }]);
        setShowHandover(false);
        setHandoverDone(true);
      }
    } catch {
      setErrorMsg("Network error while saving lead.");
    } finally {
      setLoading(false);
    }
  }

  const whatsappUrl = `https://wa.me/${siteConfig.whatsapp}?text=${encodeURIComponent(
    `Hi ${siteConfig.companyName}, my name is ${leadForm.name || "Site Manager"} (${leadForm.city}). Please assist with site security rental.`
  )}`;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setInternalOpen(true)}
        className="inline-flex items-center gap-2 rounded-full border-2 border-[#050a12] bg-[var(--accent)] px-4 py-2.5 text-xs font-bold text-[#050a12] shadow-lg hover:brightness-95 cursor-pointer"
      >
        <KavachhBotIcon className="h-5 w-5" />
        <span>Ask {siteConfig.companyName}</span>
      </button>
    );
  }

  return (
    <div
      id="kavachh-chat-dialog"
      className="fixed bottom-18 right-4 z-50 w-[330px] sm:w-[390px] border border-white/20 bg-[#0b1626] text-white shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-white/15 bg-[#050a12] px-4 py-3 text-white">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[var(--accent)]">
            <KavachhBotIcon className="h-4 w-4" />
          </span>
          <span className="text-xs font-bold uppercase tracking-wider">
            Ask {siteConfig.companyName}
          </span>
        </div>
        <button
          type="button"
          onClick={closeWidget}
          aria-label="Close assistant"
          className="cursor-pointer hover:text-[var(--accent)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Quick Questions */}
      <div className="flex flex-wrap gap-1.5 border-b border-white/15 bg-[#050a12]/70 px-3 py-2">
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => void submitQuestion(q)}
            className="border border-white/20 bg-[#0b1626] px-2 py-1 text-[10px] font-medium text-white/85 hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      <div className="max-h-72 overflow-y-auto p-3 space-y-2.5 bg-[#050a12] text-xs">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex items-start gap-2 ${
              m.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {m.role === "assistant" && (
              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)]">
                <KavachhBotIcon className="h-3.5 w-3.5" />
              </span>
            )}
            <div
              className={`whitespace-pre-line p-2.5 border max-w-[85%] ${
                m.role === "assistant"
                  ? "border-white/15 bg-[#0b1626] text-white"
                  : "border-[var(--accent)] bg-[var(--accent)] text-[#050a12] font-medium"
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-[11px] text-white/60">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)]">
              <KavachhBotIcon className="h-3 w-3" />
            </span>
            <span>{siteConfig.companyName} is typing...</span>
          </div>
        )}
        {errorMsg && (
          <div className="border border-red-400/50 bg-red-950/70 p-2 text-[11px] text-red-200">
            {errorMsg}
          </div>
        )}
      </div>

      {showHandover ? (
        <form onSubmit={submitHandover} className="border-t border-white/15 p-3 space-y-2 text-xs bg-[#0b1626]">
          <p className="font-bold text-[var(--accent)]">Hand over to a human engineer</p>
          <input
            required
            placeholder="Your Name *"
            value={leadForm.name}
            onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })}
            className="w-full border border-white/20 bg-[#050a12] px-2.5 py-1.5 text-white placeholder:text-white/45 focus:border-[var(--accent)] focus:outline-none"
          />
          <input
            required
            placeholder="Phone / WhatsApp *"
            value={leadForm.phone}
            onChange={(e) => setLeadForm({ ...leadForm, phone: e.target.value })}
            className="w-full border border-white/20 bg-[#050a12] px-2.5 py-1.5 text-white placeholder:text-white/45 focus:border-[var(--accent)] focus:outline-none"
          />
          <input
            required
            placeholder="Site Location / City *"
            value={leadForm.city}
            onChange={(e) => setLeadForm({ ...leadForm, city: e.target.value })}
            className="w-full border border-white/20 bg-[#050a12] px-2.5 py-1.5 text-white placeholder:text-white/45 focus:border-[var(--accent)] focus:outline-none"
          />
          <label className="flex items-start gap-2 text-[11px] text-white/75">
            <input
              type="checkbox"
              required
              checked={leadForm.dpdpConsent}
              onChange={(e) =>
                setLeadForm({ ...leadForm, dpdpConsent: e.target.checked })
              }
              className="mt-0.5 accent-[var(--accent)]"
            />
            Consent to callback under DPDP Act, 2023.
          </label>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-[var(--accent)] py-1.5 font-bold text-[#050a12] cursor-pointer"
            >
              Send to Team
            </button>
            <button
              type="button"
              onClick={() => setShowHandover(false)}
              className="border border-white/25 px-3 py-1.5 text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="border-t border-white/15 p-3 space-y-2 bg-[#0b1626]">
          <form onSubmit={sendMessage} className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask in English, हिंदी, or ਪੰਜਾਬੀ..."
              className="flex-1 border border-white/20 bg-[#050a12] px-2.5 py-1.5 text-xs text-white placeholder:text-white/45 focus:border-[var(--accent)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              aria-label="Send message"
              className="bg-[var(--accent)] px-3 py-1.5 text-[#050a12] font-bold hover:brightness-95 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowHandover(true)}
              className="flex flex-1 items-center justify-center gap-1.5 border border-white/20 bg-[#050a12] py-1.5 text-[11px] font-semibold text-white hover:border-[var(--accent)] cursor-pointer"
            >
              <UserCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
              Connect to Engineer
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center justify-center gap-1.5 border px-3 py-1.5 text-[11px] font-semibold ${
                handoverDone
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[#050a12]"
                  : "border-white/20 bg-[#050a12] text-white hover:border-[var(--accent)]"
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              WhatsApp
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
