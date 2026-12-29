import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";
import { isValidUuid, noteCreateSchema } from "@/lib/validation";
import { handleRouteError, jsonError } from "@/lib/api-utils";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get("course_id");
    const q = searchParams.get("q")?.trim().toLowerCase() || "";

    if (courseId && courseId !== "all" && !isValidUuid(courseId)) {
      return jsonError("Invalid course_id filter.", 400);
    }

    const supabase = getSupabaseClient();
    let query = supabase
      .from("notes")
      .select("*, course:courses(id, name, code, color)")
      .order("updated_at", { ascending: false });

    if (courseId && courseId !== "all") {
      query = query.eq("course_id", courseId);
    }

    const { data, error } = await query;
    if (error) throw error;

    const filtered = q
      ? (data ?? []).filter(
          (note) =>
            note.title.toLowerCase().includes(q) ||
            note.content.toLowerCase().includes(q) ||
            note.course?.name?.toLowerCase().includes(q)
        )
      : data ?? [];

    return NextResponse.json({ notes: filtered });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = noteCreateSchema.parse(body);

    const supabase = getSupabaseClient();
    const { data: courseExists, error: courseErr } = await supabase
      .from("courses")
      .select("id")
      .eq("id", parsed.course_id)
      .maybeSingle();

    if (courseErr) throw courseErr;
    if (!courseExists) return jsonError("Selected course does not exist.", 400);

    const { data, error } = await supabase
      .from("notes")
      .insert(parsed)
      .select("*, course:courses(id, name, code, color)")
      .single();

    if (error) throw error;

    return NextResponse.json({ note: data }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
