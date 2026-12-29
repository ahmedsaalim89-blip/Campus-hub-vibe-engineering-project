import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { DatabaseConfigError, isMissingTableError } from "./supabase";

export function jsonError(message: string, status = 500, details?: unknown) {
  return NextResponse.json(
    details !== undefined ? { error: message, details } : { error: message },
    { status }
  );
}

export function handleRouteError(err: unknown) {
  if (err instanceof ZodError) {
    return jsonError(
      err.issues[0]?.message || "Invalid request payload",
      400,
      err.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      }))
    );
  }

  if (err instanceof DatabaseConfigError) {
    return jsonError(err.message, 503, { code: "DB_NOT_CONFIGURED" });
  }

  if (err && typeof err === "object") {
    const pgErr = err as { code?: string; message?: string; status?: number };
    if (isMissingTableError(pgErr)) {
      return jsonError(
        "Database tables are missing in Supabase. Run supabase/schema.sql in your Supabase SQL Editor first.",
        503,
        { code: "SCHEMA_MISSING" }
      );
    }
    if (pgErr.code === "23503") {
      return jsonError("Referenced course does not exist.", 400);
    }
    if (pgErr.code === "22P02") {
      return jsonError("Invalid ID or input format.", 400);
    }
    if (pgErr.code === "PGRST116") {
      return jsonError("Record not found.", 404);
    }
  }

  const message =
    err instanceof Error ? err.message : "An unexpected server error occurred.";
  return jsonError(message, 500);
}
