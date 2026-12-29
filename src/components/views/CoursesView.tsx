"use client";

import { useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  FileText,
  GraduationCap,
  ListTodo,
  Pencil,
  Plus,
  Trash2,
  User,
} from "lucide-react";
import { COURSE_COLORS, type Course } from "@/lib/types";
import { Modal } from "@/components/Modal";

interface CoursesViewProps {
  courses: Course[];
  onCreate: (payload: {
    name: string;
    code: string;
    description: string;
    instructor: string;
    semester: string;
    color: string;
  }) => Promise<void>;
  onUpdate: (
    id: string,
    payload: {
      name: string;
      code: string;
      description: string;
      instructor: string;
      semester: string;
      color: string;
    }
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onFilterAssignments: (courseId: string) => void;
  onFilterNotes: (courseId: string) => void;
}

const emptyForm = {
  name: "",
  code: "",
  description: "",
  instructor: "",
  semester: "Fall 2026",
  color: COURSE_COLORS[0] as string,
};

export function CoursesView({
  courses,
  onCreate,
  onUpdate,
  onDelete,
  onFilterAssignments,
  onFilterNotes,
}: CoursesViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deletingCourse, setDeletingCourse] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState(false);

  const openCreate = () => {
    setEditingCourse(null);
    setForm({
      ...emptyForm,
      color: COURSE_COLORS[courses.length % COURSE_COLORS.length],
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (course: Course) => {
    setEditingCourse(course);
    setForm({
      name: course.name,
      code: course.code ?? "",
      description: course.description ?? "",
      instructor: course.instructor ?? "",
      semester: course.semester ?? "",
      color: course.color || COURSE_COLORS[0],
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError("Course name is required.");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editingCourse) {
        await onUpdate(editingCourse.id, form);
      } else {
        await onCreate(form);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save course.");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingCourse) return;
    setDeleting(true);
    try {
      await onDelete(deletingCourse.id);
      setDeletingCourse(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Courses</h1>
          <p className="mt-1 text-sm text-slate-500">
            Organize your enrolled subjects. Every assignment and study note links to a course.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Add Course
        </button>
      </div>

      {courses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <BookOpen className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900">No courses yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            Create your first course (e.g., Operating Systems or Database Systems) to start tracking deadlines and notes.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create Course
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <div
              key={course.id}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-slate-300 hover:shadow-md"
            >
              <div>
                <div className="h-1.5 w-full" style={{ backgroundColor: course.color }} />
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {course.code ? (
                          <span
                            className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold text-white"
                            style={{ backgroundColor: course.color }}
                          >
                            {course.code}
                          </span>
                        ) : null}
                        {course.semester ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                            <GraduationCap className="h-3.5 w-3.5" />
                            {course.semester}
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-2.5 truncate text-lg font-bold text-slate-900">
                        {course.name}
                      </h3>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(course)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                        title="Edit course"
                        aria-label={`Edit ${course.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingCourse(course)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        title="Delete course"
                        aria-label={`Delete ${course.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {course.description ? (
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                      {course.description}
                    </p>
                  ) : null}

                  {course.instructor ? (
                    <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <User className="h-3.5 w-3.5" />
                      <span>{course.instructor}</span>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                <button
                  type="button"
                  onClick={() => onFilterAssignments(course.id)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
                >
                  <ListTodo className="h-3.5 w-3.5" />
                  {course.pending_count ?? 0} active / {course.assignment_count ?? 0} tasks
                </button>
                <button
                  type="button"
                  onClick={() => onFilterNotes(course.id)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {course.note_count ?? 0} notes
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Course Modal */}
      <Modal
        open={modalOpen}
        title={editingCourse ? "Edit Course" : "Add New Course"}
        subtitle={
          editingCourse
            ? "Update course details stored in Supabase."
            : "Add a course to organize assignments, deadlines, and notes."
        }
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
              {formError}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Course Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Operating Systems"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Code
              </label>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="CS-301"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Instructor
              </label>
              <input
                type="text"
                value={form.instructor}
                onChange={(e) => setForm({ ...form, instructor: e.target.value })}
                placeholder="Dr. Ayesha Siddiqui"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Semester
              </label>
              <input
                type="text"
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
                placeholder="Fall 2026"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Description
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Brief overview of topics covered in this course..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-700">
              Color Tag
            </label>
            <div className="flex flex-wrap gap-2.5">
              {COURSE_COLORS.map((hex) => {
                const active = form.color.toLowerCase() === hex.toLowerCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setForm({ ...form, color: hex })}
                    className={`h-8 w-8 rounded-full transition ${
                      active ? "ring-2 ring-slate-900 ring-offset-2 scale-105" : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={`Pick color ${hex}`}
                  />
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {saving ? "Saving..." : editingCourse ? "Save Changes" : "Create Course"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Cascade Delete Confirmation Modal */}
      <Modal
        open={Boolean(deletingCourse)}
        title="Delete Course?"
        onClose={() => setDeletingCourse(null)}
        maxWidthClass="max-w-md"
      >
        {deletingCourse ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold">Cascade delete warning</p>
                <p className="mt-1">
                  Deleting <strong>{deletingCourse.name}</strong> will permanently remove{" "}
                  <strong>{deletingCourse.assignment_count ?? 0} assignment(s)</strong> and{" "}
                  <strong>{deletingCourse.note_count ?? 0} study note(s)</strong> linked to it from Supabase.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeletingCourse(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting ? "Deleting..." : "Delete Course & Linked Data"}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
