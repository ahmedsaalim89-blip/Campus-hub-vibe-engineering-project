import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";
import { isValidUuid, noteUpdateSchema } from "@/lib/validation";
import { handleRouteError, jsonError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) return jsonError("Invalid note ID.", 400);

    const body = await request.json();
    const parsed = noteUpdateSchema.parse(body);

    const supabase = getSupabaseClient();
    if (parsed.course_id) {
      const { data: courseExists, error: courseErr } = await supabase
        .from("courses")
        .select("id")
        .eq("id", parsed.course_id)
        .maybeSingle();
      if (courseErr) throw courseErr;
      if (!courseExists) return jsonError("Selected course does not exist.", 400);
    }

    const { data, error } = await supabase
      .from("notes")
      .update(parsed)
      .eq("id", id)
      .select("*, course:courses(id, name, code, color)")
      .maybeSingle();

    if (error) throw error;
    if (!data) return jsonError("Note not found.", 404);

    return NextResponse.json({ note: data });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) return jsonError("Invalid note ID.", 400);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("notes")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    if (!data) return jsonError("Note not found.", 404);

    return NextResponse.json({ deleted: true, id: data.id });
  } catch (err) {
    return handleRouteError(err);
  }
}
