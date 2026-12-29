import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";
import { courseUpdateSchema, isValidUuid } from "@/lib/validation";
import { handleRouteError, jsonError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) return jsonError("Invalid course ID.", 400);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("courses")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) throw error;
    if (!data) return jsonError("Course not found.", 404);

    return NextResponse.json({ course: data });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!isValidUuid(id)) return jsonError("Invalid course ID.", 400);

    const body = await request.json();
    const parsed = courseUpdateSchema.parse(body);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("courses")
      .update(parsed)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) throw error;
    if (!data) return jsonError("Course not found.", 404);

    return NextResponse.json({ course: data });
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
    if (!isValidUuid(id)) return jsonError("Invalid course ID.", 400);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("courses")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    if (!data) return jsonError("Course not found.", 404);

    return NextResponse.json({ deleted: true, id: data.id });
  } catch (err) {
    return handleRouteError(err);
  }
}
