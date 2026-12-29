import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";
import { assignmentCreateSchema, isValidUuid } from "@/lib/validation";
import { handleRouteError, jsonError } from "@/lib/api-utils";
import { ASSIGNMENT_STATUSES } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get("course_id");
    const status = searchParams.get("status");
    const sort = searchParams.get("sort") || "due_asc";

    if (courseId && courseId !== "all" && !isValidUuid(courseId)) {
      return jsonError("Invalid course_id filter.", 400);
    }
    if (
      status &&
      status !== "all" &&
      !(ASSIGNMENT_STATUSES as readonly string[]).includes(status)
    ) {
      return jsonError("Invalid status filter.", 400);
    }

    const supabase = getSupabaseClient();
    let query = supabase
      .from("assignments")
      .select("*, course:courses(id, name, code, color)");

    if (courseId && courseId !== "all") {
      query = query.eq("course_id", courseId);
    }
    if (status && status !== "all") {
      query = query.eq("status", status);
    }

    if (sort === "due_desc") {
      query = query.order("due_date", { ascending: false });
    } else if (sort === "newest") {
      query = query.order("created_at", { ascending: false });
    } else {
      query = query.order("due_date", { ascending: true });
    }

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json({ assignments: data ?? [] });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = assignmentCreateSchema.parse(body);

    const supabase = getSupabaseClient();
    const { data: courseExists, error: courseErr } = await supabase
      .from("courses")
      .select("id")
      .eq("id", parsed.course_id)
      .maybeSingle();

    if (courseErr) throw courseErr;
    if (!courseExists) return jsonError("Selected course does not exist.", 400);

    const { data, error } = await supabase
      .from("assignments")
      .insert(parsed)
      .select("*, course:courses(id, name, code, color)")
      .single();

    if (error) throw error;

    return NextResponse.json({ assignment: data }, { status: 201 });
  } catch (err) {
    return handleRouteError(err);
  }
}
