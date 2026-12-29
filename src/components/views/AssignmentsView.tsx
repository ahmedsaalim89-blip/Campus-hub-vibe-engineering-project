"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Filter,
  ListTodo,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  ASSIGNMENT_PRIORITIES,
  ASSIGNMENT_STATUSES,
  type Assignment,
  type AssignmentPriority,
  type AssignmentStatus,
  type Course,
} from "@/lib/types";
import {
  formatDueDate,
  formatRelativeDue,
  getDueBucket,
  toDateTimeLocalInput,
} from "@/lib/date-utils";
import { Modal } from "@/components/Modal";

interface AssignmentsViewProps {
  courses: Course[];
  assignments: Assignment[];
  initialCourseFilter: string;
  onCourseFilterChange: (courseId: string) => void;
  onCreate: (payload: {
    course_id: string;
    title: string;
    description: string;
    due_date: string;
    status: AssignmentStatus;
    priority: AssignmentPriority;
  }) => Promise<void>;
  onUpdate: (
    id: string,
    payload: Partial<{
      course_id: string;
      title: string;
      description: string;
      due_date: string;
      status: AssignmentStatus;
      priority: AssignmentPriority;
    }>
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onGoToCourses: () => void;
}

const STATUS_STYLE: Record<AssignmentStatus, string> = {
  Pending: "bg-slate-100 text-slate-700 border-slate-200",
  "In Progress": "bg-indigo-50 text-indigo-700 border-indigo-200",
  Done: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

const PRIORITY_STYLE: Record<AssignmentPriority, string> = {
  Low: "text-slate-600 bg-slate-100",
  Medium: "text-amber-700 bg-amber-50",
  High: "text-rose-700 bg-rose-50",
};

export function AssignmentsView({
  courses,
  assignments,
  initialCourseFilter,
  onCourseFilterChange,
  onCreate,
  onUpdate,
  onDelete,
  onGoToCourses,
}: AssignmentsViewProps) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"due_asc" | "due_desc" | "newest">("due_asc");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Assignment | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [form, setForm] = useState({
    course_id: courses[0]?.id ?? "",
    title: "",
    description: "",
    due_date: toDateTimeLocalInput(),
    status: "Pending" as AssignmentStatus,
    priority: "Medium" as AssignmentPriority,
  });

  const filtered = useMemo(() => {
    const list = assignments.filter((a) => {
      if (initialCourseFilter !== "all" && a.course_id !== initialCourseFilter) {
        return false;
      }
      if (statusFilter !== "all" && a.status !== statusFilter) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "due_desc") {
        return new Date(b.due_date).getTime() - new Date(a.due_date).getTime();
      }
      if (sortBy === "newest") {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
    });
  }, [assignments, initialCourseFilter, statusFilter, sortBy]);

  const counts = useMemo(() => {
    let overdue = 0;
    let next3 = 0;
    let done = 0;
    for (const a of assignments) {
      const bucket = getDueBucket(a.due_date, a.status);
      if (bucket === "overdue") overdue++;
      if (bucket === "next3days") next3++;
      if (bucket === "done") done++;
    }
    return { overdue, next3, done };
  }, [assignments]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      course_id:
        initialCourseFilter !== "all"
          ? initialCourseFilter
          : courses[0]?.id ?? "",
      title: "",
      description: "",
      due_date: toDateTimeLocalInput(),
      status: "Pending",
      priority: "Medium",
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (assignment: Assignment) => {
    setEditing(assignment);
    setForm({
      course_id: assignment.course_id,
      title: assignment.title,
      description: assignment.description ?? "",
      due_date: toDateTimeLocalInput(assignment.due_date),
      status: assignment.status,
      priority: assignment.priority,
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
      setFormError("Assignment title is required.");
      return;
    }
    if (!form.due_date) {
      setFormError("Due date and time are required.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const isoDue = new Date(form.due_date).toISOString();
      if (editing) {
        await onUpdate(editing.id, { ...form, due_date: isoDue });
      } else {
        await onCreate({ ...form, due_date: isoDue });
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save assignment.");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (assignment: Assignment, status: AssignmentStatus) => {
    if (assignment.status === status) return;
    setUpdatingId(assignment.id);
    try {
      await onUpdate(assignment.id, { status });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDelete = async (assignment: Assignment) => {
    if (!window.confirm(`Delete assignment "${assignment.title}"?`)) return;
    setUpdatingId(assignment.id);
    try {
      await onDelete(assignment.id);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Assignments & Deadlines
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Track status across Pending, In Progress, and Done — synced directly with the AI scheduler.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          disabled={courses.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Add Assignment
        </button>
      </div>

      {courses.length === 0 ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800">
          Add at least one course before creating assignments.{" "}
          <button
            type="button"
            onClick={onGoToCourses}
            className="font-semibold underline hover:text-amber-950"
          >
            Go to Courses →
          </button>
        </div>
      ) : null}

      {/* Quick Deadline Summary Pills */}
      <div className="flex flex-wrap gap-2.5">
        <div className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700">
          <AlertCircle className="h-4 w-4" />
          {counts.overdue} Overdue
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800">
          <CalendarClock className="h-4 w-4" />
          {counts.next3} Due in Next 3 Days
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="h-4 w-4" />
          {counts.done} Done
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
          <Filter className="h-4 w-4" />
          Filters
        </div>
        <select
          value={initialCourseFilter}
          onChange={(e) => onCourseFilterChange(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500"
        >
          <option value="all">All Courses</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code ? `${c.code} — ` : ""}
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500"
        >
          <option value="all">All Statuses</option>
          {ASSIGNMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) =>
            setSortBy(e.target.value as "due_asc" | "due_desc" | "newest")
          }
          className="ml-auto rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500"
        >
          <option value="due_asc">Due Date: Soonest First</option>
          <option value="due_desc">Due Date: Latest First</option>
          <option value="newest">Recently Added</option>
        </select>
      </div>

      {/* Assignments List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <ListTodo className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900">
            No matching assignments
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            {assignments.length === 0
              ? "Add your first assignment with a due date so CampusHub can highlight deadlines and build study plans."
              : "Try adjusting your course or status filters."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => {
            const bucket = getDueBucket(a.due_date, a.status);
            const course = a.course ?? courses.find((c) => c.id === a.course_id);
            const isOverdue = bucket === "overdue";
            const isNext3 = bucket === "next3days";

            return (
              <div
                key={a.id}
                className={`rounded-2xl border bg-white p-4 shadow-sm transition hover:shadow-md sm:p-5 ${
                  isOverdue
                    ? "border-rose-200 bg-rose-50/20"
                    : isNext3
                      ? "border-amber-200 bg-amber-50/15"
                      : "border-slate-200"
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {course ? (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                          style={{ backgroundColor: course.color || "#4f46e5" }}
                        >
                          {course.code || course.name}
                        </span>
                      ) : null}

                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${PRIORITY_STYLE[a.priority]}`}
                      >
                        {a.priority}
                      </span>

                      {isOverdue ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                          <AlertCircle className="h-3 w-3" />
                          {formatRelativeDue(a.due_date, a.status)}
                        </span>
                      ) : isNext3 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                          <CalendarClock className="h-3 w-3" />
                          {formatRelativeDue(a.due_date, a.status)}
                        </span>
                      ) : null}
                    </div>

                    <h3
                      className={`text-base font-bold ${
                        a.status === "Done"
                          ? "text-slate-400 line-through"
                          : "text-slate-900"
                      }`}
                    >
                      {a.title}
                    </h3>

                    {a.description ? (
                      <p className="text-sm text-slate-600">{a.description}</p>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        Due: {formatDueDate(a.due_date)}
                      </span>
                      {course ? <span>· {course.name}</span> : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-end">
                    <select
                      value={a.status}
                      disabled={updatingId === a.id}
                      onChange={(e) =>
                        handleQuickStatus(a, e.target.value as AssignmentStatus)
                      }
                      aria-label={`Change status for ${a.title}`}
                      className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none transition disabled:opacity-50 ${STATUS_STYLE[a.status]}`}
                    >
                      {ASSIGNMENT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(a)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        title="Edit assignment"
                        aria-label={`Edit ${a.title}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === a.id}
                        onClick={() => handleDelete(a)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                        title="Delete assignment"
                        aria-label={`Delete ${a.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        title={editing ? "Edit Assignment" : "Add Assignment"}
        subtitle="Changes save immediately to Supabase and appear in AI schedule prompts."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {formError}
            </div>
          ) : null}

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
              placeholder="e.g., CPU Scheduling Simulation Report"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Due Date & Time *
            </label>
            <input
              type="datetime-local"
              required
              value={form.due_date}
              onChange={(e) => setForm({ ...form, due_date: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as AssignmentStatus })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                {ASSIGNMENT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Priority
              </label>
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm({ ...form, priority: e.target.value as AssignmentPriority })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              >
                {ASSIGNMENT_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Description / Instructions
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Add assignment rubric, requirements, or submission notes..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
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
              {saving ? "Saving..." : editing ? "Save Changes" : "Add Assignment"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
