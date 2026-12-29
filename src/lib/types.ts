export const ASSIGNMENT_STATUSES = ["Pending", "In Progress", "Done"] as const;
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number];

export const ASSIGNMENT_PRIORITIES = ["Low", "Medium", "High"] as const;
export type AssignmentPriority = (typeof ASSIGNMENT_PRIORITIES)[number];

export const COURSE_COLORS = [
  "#4f46e5", // Indigo
  "#0d9488", // Teal
  "#d97706", // Amber
  "#e11d48", // Rose
  "#2563eb", // Blue
  "#7c3aed", // Violet
  "#059669", // Emerald
  "#db2777", // Pink
] as const;

export interface Course {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  instructor: string | null;
  semester: string | null;
  color: string;
  created_at: string;
  updated_at: string;
  assignment_count?: number;
  pending_count?: number;
  note_count?: number;
}

export interface Assignment {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  due_date: string;
  status: AssignmentStatus;
  priority: AssignmentPriority;
  created_at: string;
  updated_at: string;
  course?: Pick<Course, "id" | "name" | "code" | "color"> | null;
}

export interface Note {
  id: string;
  course_id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
  course?: Pick<Course, "id" | "name" | "code" | "color"> | null;
}

export interface ContextSourceItem {
  id: string;
  title: string;
  course_name?: string;
  meta?: string;
}

export interface ContextSummary {
  generated_at: string;
  model: string;
  matched_courses: string[];
  courses: ContextSourceItem[];
  assignments: ContextSourceItem[];
  notes: ContextSourceItem[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  context_summary: ContextSummary | null;
  created_at: string;
}

export interface HealthStatus {
  supabase: {
    configured: boolean;
    connected: boolean;
    schema_ready: boolean;
    message: string;
    host?: string;
  };
  openrouter: {
    configured: boolean;
    model: string;
    message: string;
  };
}
