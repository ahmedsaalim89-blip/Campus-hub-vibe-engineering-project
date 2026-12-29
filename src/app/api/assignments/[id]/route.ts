import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";
import { assignmentUpdateSchema, isValidUuid } from "@/lib/validation";
import { handleRouteError, jsonError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) return jsonError("Invalid assignment ID.", 400);

    const body = await request.json();
    const parsed = assignmentUpdateSchema.parse(body);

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
      .from("assignments")
      .update(parsed)
      .eq("id", id)
      .select("*, course:courses(id, name, code, color)")
      .maybeSingle();

    if (error) throw error;
    if (!data) return jsonError("Assignment not found.", 404);

    return NextResponse.json({ assignment: data });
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
    if (!isValidUuid(id)) return jsonError("Invalid assignment ID.", 400);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("assignments")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    if (!data) return jsonError("Assignment not found.", 404);

    return NextResponse.json({ deleted: true, id: data.id });
  } catch (err) {
    return handleRouteError(err);
  }
}
