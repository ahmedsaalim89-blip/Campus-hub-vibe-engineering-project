"use client";

import { useMemo, useState } from "react";
import {
  FileText,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { Course, Note } from "@/lib/types";
import { MarkdownContent } from "@/components/MarkdownContent";
import { Modal } from "@/components/Modal";

interface NotesViewProps {
  courses: Course[];
  notes: Note[];
  initialCourseFilter: string;
  onCourseFilterChange: (courseId: string) => void;
  onCreate: (payload: {
    course_id: string;
    title: string;
    content: string;
  }) => Promise<Note>;
  onUpdate: (
    id: string,
    payload: {
      course_id: string;
      title: string;
      content: string;
    }
  ) => Promise<Note>;
  onDelete: (id: string) => Promise<void>;
  onAskAiWithPrompt: (prompt: string) => void;
  onGoToCourses: () => void;
}

export function NotesView({
  courses,
  notes,
  initialCourseFilter,
  onCourseFilterChange,
  onCreate,
  onUpdate,
  onDelete,
  onAskAiWithPrompt,
  onGoToCourses,
}: NotesViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(notes[0]?.id ?? null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState({
    course_id: courses[0]?.id ?? "",
    title: "",
    content: "",
  });

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((n) => {
      if (initialCourseFilter !== "all" && n.course_id !== initialCourseFilter) {
        return false;
      }
      if (!q) return true;
      const courseName =
        n.course?.name?.toLowerCase() ??
        courses.find((c) => c.id === n.course_id)?.name?.toLowerCase() ??
        "";
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        courseName.includes(q)
      );
    });
  }, [notes, initialCourseFilter, searchQuery, courses]);

  const activeNote =
    filtered.find((n) => n.id === selectedId) ?? filtered[0] ?? null;

  const openCreate = () => {
    setEditing(null);
    setForm({
      course_id:
        initialCourseFilter !== "all"
          ? initialCourseFilter
          : courses[0]?.id ?? "",
      title: "",
      content: "",
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (note: Note) => {
    setEditing(note);
    setForm({
      course_id: note.course_id,
      title: note.title,
      content: note.content,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.course_id) {
      setFormError("Please select a course.");
      return;
    }
    if (!form.title.trim()) {
      setFormError("Note title is required.");
      return;
    }
    if (!form.content.trim()) {
      setFormError("Note content cannot be empty.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const saved = editing
        ? await onUpdate(editing.id, form)
        : await onCreate(form);
      setSelectedId(saved.id);
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save note.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (note: Note) => {
    if (!window.confirm(`Delete study note "${note.title}"?`)) return;
    await onDelete(note.id);
    if (selectedId === note.id) setSelectedId(null);
  };

  const activeCourse = activeNote
    ? activeNote.course ?? courses.find((c) => c.id === activeNote.course_id)
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Study Notes
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Save Markdown or plain-text lecture notes. The AI Assistant generates MCQs directly from them.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={courses.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          New Note
        </button>
      </div>

      {courses.length === 0 ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
          Add at least one course before saving study notes.{" "}
          <button
            type="button"
            onClick={onGoToCourses}
            className="font-semibold underline hover:text-amber-950"
          >
            Go to Courses →
          </button>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left List */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-4">
          <div className="space-y-2.5 border-b border-slate-100 p-3.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search notes by keyword..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white"
              />
            </div>
            <select
              value={initialCourseFilter}
              onChange={(e) => onCourseFilterChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500"
            >
              <option value="all">All Courses ({notes.length})</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code ? `${c.code} — ` : ""}
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-[540px] divide-y divide-slate-100 overflow-y-auto">
            {filtered.length === 0 ? (
              <div className="px-4 py-12 text-center text-sm text-slate-500">
                No matching notes found.
              </div>
            ) : (
              filtered.map((note) => {
                const course =
                  note.course ?? courses.find((c) => c.id === note.course_id);
                const selected = activeNote?.id === note.id;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => setSelectedId(note.id)}
                    className={`w-full px-4 py-3.5 text-left transition ${
                      selected
                        ? "bg-indigo-50/80 ring-1 ring-inset ring-indigo-200"
                        : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: course?.color || "#4f46e5" }}
                      />
                      <span className="truncate text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        {course?.name || "Course"}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-sm font-semibold text-slate-900">
                      {note.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                      {note.content.replace(/[#*`]/g, "")}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Reader */}
        <div className="flex min-h-[420px] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-8">
          {!activeNote ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <FileText className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">
                Select or create a study note
              </h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Notes support Markdown headings, bullet lists, tables, and code blocks.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-6 py-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {activeCourse ? (
                      <span
                        className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                        style={{ backgroundColor: activeCourse.color || "#4f46e5" }}
                      >
                        {activeCourse.code
                          ? `${activeCourse.code} · ${activeCourse.name}`
                          : activeCourse.name}
                      </span>
                    ) : null}
                    <span className="text-xs text-slate-400">
                      Updated{" "}
                      {new Date(activeNote.updated_at).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <h2 className="mt-2 text-xl font-bold text-slate-900">
                    {activeNote.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onAskAiWithPrompt(
                        `${activeCourse?.name || "This course"} ke "${activeNote.title}" notes se 5 MCQs banao with answers.`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Generate 5 MCQs
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(activeNote)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(activeNote)}
                    className="inline-flex items-center rounded-xl border border-slate-200 p-1.5 text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete note"
                    aria-label={`Delete ${activeNote.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-5">
                <MarkdownContent content={activeNote.content} />
              </div>
            </>
          )}
        </div>
      </div>

      {/* Create / Edit Note Modal */}
      <Modal
        open={modalOpen}
        title={editing ? "Edit Study Note" : "New Study Note"}
        subtitle="Markdown formatting supported. Saved notes are immediately searchable by CampusHub AI."
        onClose={() => setModalOpen(false)}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {formError}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Course *
              </label>
              <select
                required
                value={form.course_id}
                onChange={(e) => setForm({ ...form, course_id: e.target.value })}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                <option value="" disabled>
                  Select a course
                </option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code ? `${c.code} — ` : ""}
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Title *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Deadlocks & Memory Management"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Note Content (Markdown or Plain Text) *
            </label>
            <textarea
              rows={11}
              required
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder={"## Key Concepts\n- Point 1...\n- Point 2..."}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? "Saving..." : editing ? "Save Changes" : "Save Note"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
