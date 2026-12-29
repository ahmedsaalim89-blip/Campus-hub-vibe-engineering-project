"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  ChevronDown,
  ChevronUp,
  Database,
  FileText,
  ListTodo,
  Loader2,
  Send,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import type { ChatMessage, ContextSummary, HealthStatus } from "@/lib/types";
import { MarkdownContent } from "@/components/MarkdownContent";

interface ChatViewProps {
  messages: ChatMessage[];
  health: HealthStatus | null;
  sending: boolean;
  error: string | null;
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
  onSend: (message: string) => Promise<void>;
  onClearHistory: () => Promise<void>;
}

const DEMO_PROMPTS = [
  "Mere next 3 days ke assignments ke mutabiq study schedule bana do",
  "Operating Systems ke saved notes se 5 MCQs banao",
  "Which assignments are overdue or high priority right now?",
  "Database Systems normalization notes ka short revision summary do",
];

function ContextSourcesPanel({ summary }: { summary: ContextSummary }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/50 text-xs">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left font-medium text-indigo-800 transition hover:bg-indigo-50"
      >
        <span className="flex flex-wrap items-center gap-1.5">
          <Database className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
          <span>Live DB context used:</span>
          <span className="rounded-md bg-white px-1.5 py-0.5 font-semibold text-slate-700 ring-1 ring-indigo-100">
            {summary.assignments.length} assignment(s)
          </span>
          <span className="rounded-md bg-white px-1.5 py-0.5 font-semibold text-slate-700 ring-1 ring-indigo-100">
            {summary.notes.length} note(s)
          </span>
          <span className="text-indigo-500">· {summary.model}</span>
        </span>
        {open ? (
          <ChevronUp className="h-4 w-4 shrink-0 text-indigo-500" />
        ) : (
          <ChevronDown className="h-4 w-4 shrink-0 text-indigo-500" />
        )}
      </button>

      {open ? (
        <div className="space-y-2.5 border-t border-indigo-100 px-3 py-2.5 text-slate-700">
          {summary.matched_courses.length > 0 ? (
            <p>
              <span className="font-semibold text-slate-900">Matched courses:</span>{" "}
              {summary.matched_courses.join(", ")}
            </p>
          ) : null}

          <div>
            <p className="mb-1 flex items-center gap-1 font-semibold text-slate-900">
              <ListTodo className="h-3.5 w-3.5 text-indigo-600" />
              Assignments loaded ({summary.assignments.length})
            </p>
            {summary.assignments.length === 0 ? (
              <p className="text-slate-500 italic">None loaded.</p>
            ) : (
              <ul className="space-y-1 pl-4 list-disc text-slate-600">
                {summary.assignments.map((item) => (
                  <li key={item.id}>
                    <span className="font-medium text-slate-800">{item.title}</span>
                    {item.course_name ? ` — ${item.course_name}` : ""}
                    {item.meta ? ` (${item.meta})` : ""}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <p className="mb-1 flex items-center gap-1 font-semibold text-slate-900">
              <FileText className="h-3.5 w-3.5 text-indigo-600" />
              Study notes loaded ({summary.notes.length})
            </p>
            {summary.notes.length === 0 ? (
              <p className="text-slate-500 italic">None loaded.</p>
            ) : (
              <ul className="space-y-1 pl-4 list-disc text-slate-600">
                {summary.notes.map((item) => (
                  <li key={item.id}>
                    <span className="font-medium text-slate-800">{item.title}</span>
                    {item.course_name ? ` — ${item.course_name}` : ""}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ChatView({
  messages,
  health,
  sending,
  error,
  pendingPrompt,
  onConsumePendingPrompt,
  onSend,
  onClearHistory,
}: ChatViewProps) {
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

  useEffect(() => {
    if (!pendingPrompt) return;
    setInput(pendingPrompt);
    onConsumePendingPrompt();
  }, [pendingPrompt, onConsumePendingPrompt]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    setInput("");
    await onSend(trimmed);
  };

  const handleQuickPrompt = async (prompt: string) => {
    if (sending) return;
    await onSend(prompt);
  };

  const handleClear = async () => {
    if (!window.confirm("Clear all saved chat messages from Supabase?")) return;
    await onClearHistory();
  };

  const orReady = health ? health.openrouter.configured : true;

  return (
    <div className="flex h-[calc(100vh-8.5rem)] min-h-[540px] flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            AI Study Assistant
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Powered by OpenRouter · Reads your live Supabase courses, deadlines, and notes on every message.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {health?.openrouter.model ? (
            <span className="hidden rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 sm:inline-flex">
              Model: {health.openrouter.model}
            </span>
          ) : null}
          {messages.length > 0 ? (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Chat
            </button>
          ) : null}
        </div>
      </div>

      {!orReady ? (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">OpenRouter API key not configured</p>
            <p className="mt-0.5">
              Add <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs">OPENROUTER_API_KEY</code> to{" "}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 text-xs">.env.local</code> and restart the server.
            </p>
          </div>
        </div>
      ) : null}

      {/* Chat Container */}
      <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-200">
                <Sparkles className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                Ask anything about your real study data
              </h2>
              <p className="mt-1 max-w-md text-sm text-slate-500">
                Try English or Roman Urdu prompts. Every answer lists the exact assignments and notes loaded from Supabase.
              </p>

              <div className="mt-6 grid w-full max-w-2xl gap-2.5 sm:grid-cols-2">
                {DEMO_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={sending}
                    onClick={() => handleQuickPrompt(prompt)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-800 disabled:opacity-50"
                  >
                    “{prompt}”
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                >
                  {!isUser ? (
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                      <Bot className="h-4 w-4" />
                    </div>
                  ) : null}

                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[78%] ${
                      isUser
                        ? "bg-indigo-600 text-sm text-white shadow-sm"
                        : "border border-slate-200 bg-slate-50/70 text-slate-900"
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    ) : (
                      <>
                        <MarkdownContent content={msg.content} />
                        {msg.context_summary ? (
                          <ContextSourcesPanel summary={msg.context_summary} />
                        ) : null}
                      </>
                    )}
                  </div>

                  {isUser ? (
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-600">
                      <User className="h-4 w-4" />
                    </div>
                  ) : null}
                </div>
              );
            })
          )}

          {sending ? (
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Bot className="h-4 w-4" />
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                Reading live Supabase data & generating response...
              </div>
            </div>
          ) : null}

          <div ref={endRef} />
        </div>

        {error ? (
          <div className="mx-4 mb-2 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 sm:mx-6">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-100 bg-slate-50/60 p-3 sm:p-4"
        >
          <div className="flex items-end gap-2">
            <textarea
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void handleSubmit(e);
                }
              }}
              placeholder="Ask in English or Roman Urdu... (Enter to send)"
              className="max-h-32 flex-1 resize-none rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
