import { getSupabaseClient } from "./supabase";
import type { Assignment, ContextSourceItem, ContextSummary, Course, Note } from "./types";

const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "but", "if", "then", "else", "for", "from", "with",
  "into", "about", "that", "this", "these", "those", "your", "mine", "what", "which",
  "when", "where", "who", "how", "why", "can", "could", "should", "would", "will",
  "have", "has", "had", "does", "did", "are", "was", "were", "been", "being", "you",
  "me", "my", "our", "all", "any", "some", "more", "most", "make", "give", "create",
  "build", "generate", "help", "please", "based", "using", "need", "want", "tell",
  // Roman Urdu common fillers
  "mere", "mera", "meri", "mujhe", "mujko", "aap", "aapke", "tum", "hum", "hai",
  "hain", "tha", "thi", "the", "ko", "ke", "ka", "ki", "se", "me", "mein", "par",
  "pe", "aur", "ya", "bhi", "kuch", "sab", "ek", "do", "banao", "bana", "batao",
  "kar", "karo", "karna", "mutabiq", "sath", "liye", "wala", "wali", "wale",
  "saved", "notes", "note", "assignment", "assignments", "deadline", "deadlines",
  "study", "schedule", "plan", "mcq", "mcqs", "quiz", "questions", "question",
  "next", "days", "day", "today", "tomorrow", "week", "upcoming", "course", "courses",
]);

const COURSE_ALIASES: Record<string, string[]> = {
  "operating systems": ["os", "opsys", "operating system"],
  "database systems": ["db", "dbms", "database", "sql"],
  "computer networks": ["cn", "networking", "networks", "network"],
  "software engineering": ["se", "swe"],
  "data structures": ["dsa", "ds", "algorithms"],
  "artificial intelligence": ["ai"],
  "machine learning": ["ml"],
  "web engineering": ["web", "webdev"],
};

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function getCourseMatchTokens(course: Course): string[] {
  const lowerName = course.name.toLowerCase();
  const tokens = new Set<string>();
  tokens.add(lowerName);
  if (course.code) {
    tokens.add(course.code.toLowerCase());
    tokens.add(course.code.toLowerCase().replace(/[^a-z0-9]/g, ""));
  }
  for (const part of lowerName.split(/\s+/)) {
    if (part.length >= 3 && !STOP_WORDS.has(part)) {
      tokens.add(part);
    }
  }
  for (const [key, aliases] of Object.entries(COURSE_ALIASES)) {
    if (lowerName.includes(key)) {
      aliases.forEach((a) => tokens.add(a));
    }
  }
  return Array.from(tokens);
}

function formatDueRelative(dueIso: string, now: Date): string {
  const due = new Date(dueIso);
  const diffMs = due.getTime() - now.getTime();
  const diffHours = Math.round(diffMs / (1000 * 60 * 60));
  const formatted = due.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  if (diffHours < 0) {
    return `${formatted} (OVERDUE by ${Math.abs(diffHours)}h)`;
  }
  if (diffHours <= 24) {
    return `${formatted} (due in ${diffHours}h)`;
  }
  const diffDays = Math.round(diffHours / 24);
  return `${formatted} (due in ${diffDays}d)`;
}

function trimExcerpt(content: string, maxChars: number): string {
  const cleaned = content.replace(/\r\n/g, "\n").trim();
  if (cleaned.length <= maxChars) return cleaned;
  return `${cleaned.slice(0, maxChars).trim()}\n...[trimmed]`;
}

export interface StudyContextResult {
  contextText: string;
  summary: ContextSummary;
  nowIso: string;
}

/**
 * Fetches live courses, upcoming/active assignments, and relevant study notes
 * directly from Supabase and formats a token-conscious grounded context block.
 */
export async function buildStudyContext(
  userMessage: string,
  model: string
): Promise<StudyContextResult> {
  const supabase = getSupabaseClient();
  const now = new Date();
  const msgLower = userMessage.toLowerCase();
  const msgWords = new Set(
    msgLower
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/\s+/)
      .filter(Boolean)
  );
  const keywords = tokenize(userMessage);

  // Run all three live DB reads in parallel
  const [coursesRes, assignmentsRes, notesRes] = await Promise.all([
    supabase.from("courses").select("*").order("name", { ascending: true }),
    supabase
      .from("assignments")
      .select("*, course:courses(id, name, code, color)")
      .order("due_date", { ascending: true }),
    supabase
      .from("notes")
      .select("*, course:courses(id, name, code, color)")
      .order("updated_at", { ascending: false })
      .limit(40),
  ]);

  if (coursesRes.error) throw coursesRes.error;
  if (assignmentsRes.error) throw assignmentsRes.error;
  if (notesRes.error) throw notesRes.error;

  const courses = (coursesRes.data ?? []) as Course[];
  const allAssignments = (assignmentsRes.data ?? []) as Assignment[];
  const allNotes = (notesRes.data ?? []) as Note[];

  // Identify courses explicitly mentioned in the user's message
  const matchedCourseIds = new Set<string>();
  const matchedCourseNames: string[] = [];
  for (const course of courses) {
    const matchTokens = getCourseMatchTokens(course);
    const matched = matchTokens.some((token) => {
      if (token.includes(" ")) {
        return msgLower.includes(token);
      }
      if (token.length <= 3) {
        return msgWords.has(token);
      }
      return msgLower.includes(token);
    });
    if (matched) {
      matchedCourseIds.add(course.id);
      matchedCourseNames.push(course.name);
    }
  }

  // Prioritize active assignments (Pending / In Progress), overdue + upcoming first
  const activeAssignments = allAssignments.filter((a) => a.status !== "Done");
  const doneAssignments = allAssignments.filter((a) => a.status === "Done");

  let selectedAssignments: Assignment[];
  if (matchedCourseIds.size > 0) {
    const courseActive = activeAssignments.filter((a) =>
      matchedCourseIds.has(a.course_id)
    );
    const otherActive = activeAssignments.filter(
      (a) => !matchedCourseIds.has(a.course_id)
    );
    selectedAssignments = [...courseActive, ...otherActive.slice(0, 6)].slice(0, 18);
  } else {
    selectedAssignments = activeAssignments.slice(0, 18);
  }

  const mentionsCompleted =
    msgLower.includes("done") ||
    msgLower.includes("completed") ||
    msgLower.includes("finished") ||
    msgLower.includes("mukammal") ||
    msgLower.includes("history");

  if (mentionsCompleted && doneAssignments.length > 0) {
    selectedAssignments = [
      ...selectedAssignments,
      ...doneAssignments.slice(0, 6),
    ];
  }

  // Score and select relevant notes
  const scoredNotes = allNotes.map((note) => {
    let score = 0;
    const titleLower = note.title.toLowerCase();
    const contentLower = note.content.toLowerCase();
    if (matchedCourseIds.has(note.course_id)) score += 10;
    for (const kw of keywords) {
      if (titleLower.includes(kw)) score += 4;
      if (contentLower.includes(kw)) score += 2;
    }
    return { note, score };
  });

  const hasNoteMatches = scoredNotes.some((item) => item.score > 0);
  const selectedNotes = hasNoteMatches
    ? scoredNotes
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 6)
        .map((item) => item.note)
    : allNotes.slice(0, 4);

  // If the user explicitly asked about a specific course that exists, keep notes strictly scoped if any matched
  const finalNotes =
    matchedCourseIds.size > 0
      ? selectedNotes.filter((n) => matchedCourseIds.has(n.course_id))
      : selectedNotes;

  const noteCharBudget = finalNotes.length <= 2 ? 4200 : 2400;

  // Format context sections
  const courseLines =
    courses.length > 0
      ? courses
          .map(
            (c) =>
              `- ${c.code ? `[${c.code}] ` : ""}${c.name}${c.instructor ? ` — Instructor: ${c.instructor}` : ""}${c.semester ? ` (${c.semester})` : ""}`
          )
          .join("\n")
      : "(No courses saved in the database yet.)";

  const assignmentLines =
    selectedAssignments.length > 0
      ? selectedAssignments
          .map((a) => {
            const cName = a.course?.name || "Unknown Course";
            const cCode = a.course?.code ? ` (${a.course.code})` : "";
            const desc = a.description ? ` | Details: ${trimExcerpt(a.description, 220)}` : "";
            return `- [${a.status}] [${a.priority} priority] ${a.title} — Course: ${cName}${cCode} | Due: ${formatDueRelative(a.due_date, now)}${desc}`;
          })
          .join("\n")
      : "(No matching upcoming or active assignments found in the database.)";

  const noteLines =
    finalNotes.length > 0
      ? finalNotes
          .map((n) => {
            const cName = n.course?.name || "Unknown Course";
            const updated = new Date(n.updated_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            });
            return `### Note: "${n.title}" — Course: ${cName} (Updated: ${updated})\n${trimExcerpt(n.content, noteCharBudget)}`;
          })
          .join("\n\n")
      : matchedCourseIds.size > 0
        ? `(No saved study notes found for: ${matchedCourseNames.join(", ")}.)`
        : "(No study notes saved in the database yet.)";

  const threeDaysOut = new Date(now.getTime() + 72 * 60 * 60 * 1000).toLocaleString(
    "en-US",
    {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );

  const contextText = [
    `CURRENT SERVER DATE/TIME: ${now.toLocaleString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })} (Next 3 days window ends: ${threeDaysOut})`,
    `MATCHED COURSES IN PROMPT: ${matchedCourseNames.length > 0 ? matchedCourseNames.join(", ") : "None specified (general query)"}`,
    "",
    `## COURSES IN DATABASE (${courses.length})`,
    courseLines,
    "",
    `## ASSIGNMENTS & DEADLINES (${selectedAssignments.length} loaded; ${doneAssignments.length} total Done in DB)`,
    assignmentLines,
    "",
    `## SAVED STUDY NOTES (${finalNotes.length} loaded)`,
    noteLines,
  ].join("\n");

  const summary: ContextSummary = {
    generated_at: now.toISOString(),
    model,
    matched_courses: matchedCourseNames,
    courses: courses.map(
      (c): ContextSourceItem => ({
        id: c.id,
        title: c.name,
        meta: c.code ?? undefined,
      })
    ),
    assignments: selectedAssignments.map(
      (a): ContextSourceItem => ({
        id: a.id,
        title: a.title,
        course_name: a.course?.name ?? undefined,
        meta: `${a.status} · ${a.priority}`,
      })
    ),
    notes: finalNotes.map(
      (n): ContextSourceItem => ({
        id: n.id,
        title: n.title,
        course_name: n.course?.name ?? undefined,
        meta: `${n.content.length} chars`,
      })
    ),
  };

  return { contextText, summary, nowIso: now.toISOString() };
}
