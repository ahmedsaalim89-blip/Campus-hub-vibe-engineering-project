export function getDueBucket(dueIso: string, status: string): "overdue" | "next3days" | "upcoming" | "done" {
  if (status === "Done") return "done";
  const now = Date.now();
  const due = new Date(dueIso).getTime();
  if (Number.isNaN(due)) return "upcoming";
  if (due < now) return "overdue";
  if (due - now <= 72 * 60 * 60 * 1000) return "next3days";
  return "upcoming";
}

export function formatDueDate(dueIso: string): string {
  const date = new Date(dueIso);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelativeDue(dueIso: string, status: string): string {
  if (status === "Done") return "Completed";
  const now = Date.now();
  const due = new Date(dueIso).getTime();
  if (Number.isNaN(due)) return "";
  const diffHours = Math.round((due - now) / (1000 * 60 * 60));
  if (diffHours < 0) {
    const abs = Math.abs(diffHours);
    if (abs < 24) return `Overdue by ${abs}h`;
    return `Overdue by ${Math.round(abs / 24)}d`;
  }
  if (diffHours === 0) return "Due within 1h";
  if (diffHours < 24) return `Due in ${diffHours}h`;
  return `Due in ${Math.round(diffHours / 24)}d`;
}

export function toDateTimeLocalInput(iso?: string): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 24 * 60 * 60 * 1000);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
