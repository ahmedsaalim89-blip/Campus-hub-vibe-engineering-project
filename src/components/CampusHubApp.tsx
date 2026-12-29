"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Database,
  FileText,
  GraduationCap,
  LayoutDashboard,
  ListTodo,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  ASSIGNMENT_STATUSES,
  type Assignment,
  type AssignmentPriority,
  type AssignmentStatus,
  type ChatMessage,
  type Course,
  type HealthStatus,
  type Note,
} from "@/lib/types";
import {
  formatDueDate,
  formatRelativeDue,
  getDueBucket,
} from "@/lib/date-utils";
import { CoursesView } from "@/components/views/CoursesView";
import { AssignmentsView } from "@/components/views/AssignmentsView";
import { NotesView } from "@/components/views/NotesView";
import { ChatView } from "@/components/views/ChatView";

type TabKey = "overview" | "courses" | "assignments" | "notes" | "chat";

async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

const NAV_ITEMS: Array<{
  key: TabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "courses", label: "Courses", icon: BookOpen },
  { key: "assignments", label: "Assignments", icon: ListTodo },
  { key: "notes", label: "Study Notes", icon: FileText },
  { key: "chat", label: "AI Assistant", icon: Sparkles },
];

export function CampusHubApp() {
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const [assignmentsCourseFilter, setAssignmentsCourseFilter] = useState("all");
  const [notesCourseFilter, setNotesCourseFilter] = useState("all");

  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  }, []);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const healthRes = await apiRequest<HealthStatus>("/api/health");
      setHealth(healthRes);

      if (!healthRes.supabase.schema_ready) {
        setCourses([]);
        setAssignments([]);
        setNotes([]);
        setMessages([]);
        return;
      }

      const [cRes, aRes, nRes, mRes] = await Promise.all([
        apiRequest<{ courses: Course[] }>("/api/courses"),
        apiRequest<{ assignments: Assignment[] }>("/api/assignments?sort=due_asc"),
        apiRequest<{ notes: Note[] }>("/api/notes"),
        apiRequest<{ messages: ChatMessage[] }>("/api/chat"),
      ]);

      setCourses(cRes.courses);
      setAssignments(aRes.assignments);
      setNotes(nRes.notes);
      setMessages(mRes.messages);
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to load data from server."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  const refreshCourses = useCallback(async () => {
    const cRes = await apiRequest<{ courses: Course[] }>("/api/courses");
    setCourses(cRes.courses);
  }, []);

  // Course CRUD
  const handleCreateCourse = async (payload: {
    name: string;
    code: string;
    description: string;
    instructor: string;
    semester: string;
    color: string;
  }) => {
    const res = await apiRequest<{ course: Course }>("/api/courses", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setCourses((prev) => [res.course, ...prev]);
    showToast("success", `Course "${res.course.name}" created.`);
  };

  const handleUpdateCourse = async (
    id: string,
    payload: {
      name: string;
      code: string;
      description: string;
      instructor: string;
      semester: string;
      color: string;
    }
  ) => {
    const res = await apiRequest<{ course: Course }>(`/api/courses/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    await Promise.all([
      refreshCourses(),
      apiRequest<{ assignments: Assignment[] }>("/api/assignments?sort=due_asc").then(
        (r) => setAssignments(r.assignments)
      ),
      apiRequest<{ notes: Note[] }>("/api/notes").then((r) => setNotes(r.notes)),
    ]);
    showToast("success", `Course "${res.course.name}" updated.`);
  };

  const handleDeleteCourse = async (id: string) => {
    await apiRequest(`/api/courses/${id}`, { method: "DELETE" });
    setCourses((prev) => prev.filter((c) => c.id !== id));
    setAssignments((prev) => prev.filter((a) => a.course_id !== id));
    setNotes((prev) => prev.filter((n) => n.course_id !== id));
    if (assignmentsCourseFilter === id) setAssignmentsCourseFilter("all");
    if (notesCourseFilter === id) setNotesCourseFilter("all");
    showToast("success", "Course and its linked assignments/notes deleted.");
  };

  // Assignment CRUD
  const handleCreateAssignment = async (payload: {
    course_id: string;
    title: string;
    description: string;
    due_date: string;
    status: AssignmentStatus;
    priority: AssignmentPriority;
  }) => {
    const res = await apiRequest<{ assignment: Assignment }>("/api/assignments", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setAssignments((prev) =>
      [...prev, res.assignment].sort(
        (a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
      )
    );
    await refreshCourses();
    showToast("success", `Assignment "${res.assignment.title}" added.`);
  };

  const handleUpdateAssignment = async (
    id: string,
    payload: Partial<{
      course_id: string;
      title: string;
      description: string;
      due_date: string;
      status: AssignmentStatus;
      priority: AssignmentPriority;
    }>
  ) => {
    const res = await apiRequest<{ assignment: Assignment }>(
      `/api/assignments/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    );
    setAssignments((prev) =>
      prev
        .map((a) => (a.id === id ? res.assignment : a))
        .sort(
          (a, b) => new Date(a.due_date).getTime() - new Date(b.due_date).getTime()
        )
    );
    await refreshCourses();
    showToast("success", "Assignment updated.");
  };

  const handleDeleteAssignment = async (id: string) => {
    await apiRequest(`/api/assignments/${id}`, { method: "DELETE" });
    setAssignments((prev) => prev.filter((a) => a.id !== id));
    await refreshCourses();
    showToast("success", "Assignment deleted.");
  };

  // Note CRUD
  const handleCreateNote = async (payload: {
    course_id: string;
    title: string;
    content: string;
  }) => {
    const res = await apiRequest<{ note: Note }>("/api/notes", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    setNotes((prev) => [res.note, ...prev]);
    await refreshCourses();
    showToast("success", `Note "${res.note.title}" saved.`);
    return res.note;
  };

  const handleUpdateNote = async (
    id: string,
    payload: {
      course_id: string;
      title: string;
      content: string;
    }
  ) => {
    const res = await apiRequest<{ note: Note }>(`/api/notes/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
    setNotes((prev) => [res.note, ...prev.filter((n) => n.id !== id)]);
    await refreshCourses();
    showToast("success", `Note "${res.note.title}" updated.`);
    return res.note;
  };

  const handleDeleteNote = async (id: string) => {
    await apiRequest(`/api/notes/${id}`, { method: "DELETE" });
    setNotes((prev) => prev.filter((n) => n.id !== id));
    await refreshCourses();
    showToast("success", "Study note deleted.");
  };

  // AI Chat
  const handleSendChat = async (message: string) => {
    setChatSending(true);
    setChatError(null);
    try {
      const res = await apiRequest<{
        userMessage: ChatMessage;
        assistantMessage: ChatMessage;
      }>("/api/chat", {
        method: "POST",
        body: JSON.stringify({ message }),
      });
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : "Failed to send message.");
    } finally {
      setChatSending(false);
    }
  };

  const handleClearChat = async () => {
    await apiRequest("/api/chat", { method: "DELETE" });
    setMessages([]);
    setChatError(null);
    showToast("success", "Chat history cleared.");
  };

  const jumpToAiPrompt = (prompt: string) => {
    setPendingPrompt(prompt);
    setActiveTab("chat");
  };

  // Dashboard metrics
  const stats = useMemo(() => {
    let overdue = 0;
    let next3Days = 0;
    let done = 0;
    let active = 0;
    for (const a of assignments) {
      const b = getDueBucket(a.due_date, a.status);
      if (b === "overdue") overdue++;
      if (b === "next3days") next3Days++;
      if (b === "done") done++;
      else active++;
    }
    return { overdue, next3Days, done, active };
  }, [assignments]);

  const urgentAssignments = useMemo(
    () =>
      assignments
        .filter((a) => {
          const b = getDueBucket(a.due_date, a.status);
          return b === "overdue" || b === "next3days";
        })
        .slice(0, 5),
    [assignments]
  );

  const schemaReady = health?.supabase.schema_ready ?? false;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-200">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold leading-none text-slate-900">
              CampusHub
            </p>
            <p className="mt-1 text-[11px] font-medium text-slate-500">
              Study & Assignment AI
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? "bg-indigo-50 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${active ? "text-indigo-600" : "text-slate-400"}`}
                />
                <span>{item.label}</span>
                {item.key === "assignments" && stats.overdue + stats.next3Days > 0 ? (
                  <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                    {stats.overdue + stats.next3Days}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Live Integration Status */}
        <div className="space-y-2 border-t border-slate-100 p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-500">Live Status</span>
            <button
              type="button"
              onClick={() => void loadAll(true)}
              className="rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              title="Refresh data & status"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
            </button>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-2">
            <span
              className={`h-2 w-2 rounded-full ${
                health?.supabase.schema_ready
                  ? "bg-emerald-500"
                  : health?.supabase.connected
                    ? "bg-amber-500"
                    : "bg-rose-500"
              }`}
            />
            <span className="truncate font-medium text-slate-700">
              {health?.supabase.schema_ready
                ? "Supabase connected"
                : health?.supabase.connected
                  ? "Schema missing"
                  : "Supabase offline"}
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-2">
            <span
              className={`h-2 w-2 rounded-full ${
                health?.openrouter.configured ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            <span className="truncate font-medium text-slate-700">
              {health?.openrouter.configured
                ? "OpenRouter ready"
                : "API key missing"}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <GraduationCap className="h-4 w-4" />
              </div>
              <span className="text-base font-bold text-slate-900">CampusHub</span>
            </div>
            <button
              type="button"
              onClick={() => void loadAll(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600"
              aria-label="Refresh"
            >
              <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            </button>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {/* Toast */}
          {toast ? (
            <div
              className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
                toast.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-rose-200 bg-rose-50 text-rose-800"
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : (
                <AlertCircle className="h-4 w-4 text-rose-600" />
              )}
              {toast.text}
            </div>
          ) : null}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-28 text-slate-500">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
              <p className="mt-3 text-sm font-medium">
                Connecting to Supabase...
              </p>
            </div>
          ) : !schemaReady ? (
            <div className="mx-auto max-w-2xl rounded-2xl border border-amber-200 bg-white p-6 shadow-sm sm:p-8">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Database className="h-6 w-6" />
                </div>
                <div className="space-y-3">
                  <h1 className="text-xl font-bold text-slate-900">
                    Finish Supabase Setup
                  </h1>
                  <p className="text-sm text-slate-600">
                    {health?.supabase.message}
                  </p>
                  {health?.supabase.host ? (
                    <p className="text-xs text-slate-500">
                      Project host:{" "}
                      <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-800">
                        {health.supabase.host}
                      </code>
                    </p>
                  ) : null}
                  <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
                    <li>
                      Open your <strong>Supabase Dashboard → SQL Editor → New query</strong>.
                    </li>
                    <li>
                      Paste and run{" "}
                      <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                        supabase/schema.sql
                      </code>{" "}
                      to create <code className="text-xs">courses</code>,{" "}
                      <code className="text-xs">assignments</code>,{" "}
                      <code className="text-xs">notes</code>, and{" "}
                      <code className="text-xs">chat_messages</code>.
                    </li>
                    <li>
                      Optionally run{" "}
                      <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
                        npm run seed
                      </code>{" "}
                      (or paste <code className="text-xs">supabase/seed.sql</code>) to load Operating Systems, Database Systems, and Computer Networks demo data.
                    </li>
                  </ol>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => void loadAll(true)}
                      disabled={refreshing}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                      />
                      Recheck Connection
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {activeTab === "overview" ? (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        Welcome back to CampusHub
                      </h1>
                      <p className="mt-1 text-sm text-slate-500">
                        Your courses, deadlines, study notes, and OpenRouter AI assistant — all synced live with Supabase.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab("chat")}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                    >
                      <Sparkles className="h-4 w-4" />
                      Open AI Assistant
                    </button>
                  </div>

                  {/* KPI Grid */}
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <button
                      type="button"
                      onClick={() => setActiveTab("courses")}
                      className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-indigo-300"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Courses
                        </span>
                        <BookOpen className="h-4 w-4 text-indigo-600" />
                      </div>
                      <p className="mt-2 text-3xl font-bold text-slate-900">
                        {courses.length}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Active subjects enrolled
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAssignmentsCourseFilter("all");
                        setActiveTab("assignments");
                      }}
                      className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5 text-left shadow-sm transition hover:border-rose-300"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wide text-rose-700">
                          Overdue
                        </span>
                        <AlertTriangle className="h-4 w-4 text-rose-600" />
                      </div>
                      <p className="mt-2 text-3xl font-bold text-rose-700">
                        {stats.overdue}
                      </p>
                      <p className="mt-1 text-xs text-rose-600">
                        Needs immediate attention
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAssignmentsCourseFilter("all");
                        setActiveTab("assignments");
                      }}
                      className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 text-left shadow-sm transition hover:border-amber-300"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                          Next 3 Days
                        </span>
                        <CalendarClock className="h-4 w-4 text-amber-600" />
                      </div>
                      <p className="mt-2 text-3xl font-bold text-amber-800">
                        {stats.next3Days}
                      </p>
                      <p className="mt-1 text-xs text-amber-700">
                        {stats.active} total active tasks
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setNotesCourseFilter("all");
                        setActiveTab("notes");
                      }}
                      className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-indigo-300"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          Study Notes
                        </span>
                        <FileText className="h-4 w-4 text-teal-600" />
                      </div>
                      <p className="mt-2 text-3xl font-bold text-slate-900">
                        {notes.length}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Ready for AI MCQ quizzes
                      </p>
                    </button>
                  </div>

                  {/* Two-column Overview Body */}
                  <div className="grid gap-6 lg:grid-cols-12">
                    {/* Urgent Deadlines */}
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
                      <div className="mb-4 flex items-center justify-between">
                        <div>
                          <h2 className="text-base font-bold text-slate-900">
                            Overdue & Next 3 Days
                          </h2>
                          <p className="text-xs text-slate-500">
                            Quickly update task status right from here.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab("assignments")}
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                        >
                          View all →
                        </button>
                      </div>

                      {urgentAssignments.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-500">
                          All clear! No overdue or next-3-days assignments right now.
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {urgentAssignments.map((a) => {
                            const bucket = getDueBucket(a.due_date, a.status);
                            const course =
                              a.course ??
                              courses.find((c) => c.id === a.course_id);
                            return (
                              <div
                                key={a.id}
                                className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${
                                  bucket === "overdue"
                                    ? "border-rose-200 bg-rose-50/40"
                                    : "border-amber-200 bg-amber-50/30"
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    {course ? (
                                      <span
                                        className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                                        style={{
                                          backgroundColor: course.color || "#4f46e5",
                                        }}
                                      >
                                        {course.code || course.name}
                                      </span>
                                    ) : null}
                                    <span
                                      className={`text-[11px] font-bold ${
                                        bucket === "overdue"
                                          ? "text-rose-700"
                                          : "text-amber-800"
                                      }`}
                                    >
                                      {formatRelativeDue(a.due_date, a.status)}
                                    </span>
                                  </div>
                                  <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                                    {a.title}
                                  </p>
                                  <p className="text-xs text-slate-500">
                                    {formatDueDate(a.due_date)}
                                  </p>
                                </div>

                                <select
                                  value={a.status}
                                  onChange={(e) =>
                                    void handleUpdateAssignment(a.id, {
                                      status: e.target.value as AssignmentStatus,
                                    })
                                  }
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none focus:border-indigo-500"
                                >
                                  {ASSIGNMENT_STATUSES.map((s) => (
                                    <option key={s} value={s}>
                                      {s}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>

                    {/* AI Demo Launcher */}
                    <section className="flex flex-col justify-between rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-600 to-violet-700 p-5 text-white shadow-md lg:col-span-5">
                      <div>
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
                          <Sparkles className="h-3.5 w-3.5" />
                          Live DB AI Assistant
                        </div>
                        <h2 className="mt-3 text-xl font-bold leading-snug">
                          Turn real deadlines & notes into study plans and MCQs
                        </h2>
                        <p className="mt-1.5 text-sm text-indigo-100">
                          Supports English and Roman Urdu prompts. Shows exact database sources used on every answer.
                        </p>

                        <div className="mt-5 space-y-2">
                          <button
                            type="button"
                            onClick={() =>
                              jumpToAiPrompt(
                                "Mere next 3 days ke assignments ke mutabiq study schedule bana do"
                              )
                            }
                            className="w-full rounded-xl bg-white/15 px-3.5 py-2.5 text-left text-xs font-medium text-white transition hover:bg-white/25"
                          >
                            “Mere next 3 days ke assignments ke mutabiq study schedule bana do”
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              jumpToAiPrompt(
                                "Operating Systems ke saved notes se 5 MCQs banao"
                              )
                            }
                            className="w-full rounded-xl bg-white/15 px-3.5 py-2.5 text-left text-xs font-medium text-white transition hover:bg-white/25"
                          >
                            “Operating Systems ke saved notes se 5 MCQs banao”
                          </button>
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-white/15 pt-4 text-xs text-indigo-100">
                        <span>{courses.length} courses · {notes.length} notes indexed live</span>
                        <button
                          type="button"
                          onClick={() => setActiveTab("chat")}
                          className="font-semibold text-white underline-offset-2 hover:underline"
                        >
                          Launch Chat →
                        </button>
                      </div>
                    </section>
                  </div>
                </div>
              ) : null}

              {activeTab === "courses" ? (
                <CoursesView
                  courses={courses}
                  onCreate={handleCreateCourse}
                  onUpdate={handleUpdateCourse}
                  onDelete={handleDeleteCourse}
                  onFilterAssignments={(courseId) => {
                    setAssignmentsCourseFilter(courseId);
                    setActiveTab("assignments");
                  }}
                  onFilterNotes={(courseId) => {
                    setNotesCourseFilter(courseId);
                    setActiveTab("notes");
                  }}
                />
              ) : null}

              {activeTab === "assignments" ? (
                <AssignmentsView
                  courses={courses}
                  assignments={assignments}
                  initialCourseFilter={assignmentsCourseFilter}
                  onCourseFilterChange={setAssignmentsCourseFilter}
                  onCreate={handleCreateAssignment}
                  onUpdate={handleUpdateAssignment}
                  onDelete={handleDeleteAssignment}
                  onGoToCourses={() => setActiveTab("courses")}
                />
              ) : null}

              {activeTab === "notes" ? (
                <NotesView
                  courses={courses}
                  notes={notes}
                  initialCourseFilter={notesCourseFilter}
                  onCourseFilterChange={setNotesCourseFilter}
                  onCreate={handleCreateNote}
                  onUpdate={handleUpdateNote}
                  onDelete={handleDeleteNote}
                  onAskAiWithPrompt={jumpToAiPrompt}
                  onGoToCourses={() => setActiveTab("courses")}
                />
              ) : null}

              {activeTab === "chat" ? (
                <ChatView
                  messages={messages}
                  health={health}
                  sending={chatSending}
                  error={chatError}
                  pendingPrompt={pendingPrompt}
                  onConsumePendingPrompt={() => setPendingPrompt(null)}
                  onSend={handleSendChat}
                  onClearHistory={handleClearChat}
                />
              ) : null}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
