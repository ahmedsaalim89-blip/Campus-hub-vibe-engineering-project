import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";
import { courseCreateSchema } from "@/lib/validation";
import { handleRouteError } from "@/lib/api-utils";
import type { Course } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = getSupabaseClient();
    const [coursesRes, assignmentsRes, notesRes] = await Promise.all([
      supabase.from("courses").select("*").order("created_at", { ascending: false }),
      supabase.from("assignments").select("course_id, status"),
      supabase.from("notes").select("course_id"),
    ]);

    if (coursesRes.error) throw coursesRes.error;
    if (assignmentsRes.error) throw assignmentsRes.error;
    if (notesRes.error) throw notesRes.error;

    const assignCount = new Map<string, number>();
    const pendingCount = new Map<string, number>();
    for (const row of assignmentsRes.data ?? []) {
      assignCount.set(row.course_id, (assignCount.get(row.course_id) ?? 0) + 1);
      if (row.status !== "Done") {
        pendingCount.set(row.course_id, (pendingCount.get(row.course_id) ?? 0) + 1);
      }
    }

    const noteCount = new Map<string, number>();
    for (const row of notesRes.data ?? []) {
      noteCount.set(row.course_id, (noteCount.get(row.course_id) ?? 0) + 1);
    }

    const data: Course[] = (coursesRes.data ?? []).map((course) => ({
      ...(course as Course),
      assignment_count: assignCount.get(course.id) ?? 0,
      pending_count: pendingCount.get(course.id) ?? 0,
      note_count: noteCount.get(course.id) ?? 0,
    }));

    return NextResponse.json({ courses: data });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = courseCreateSchema.parse(body);

    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("courses")
      .insert(parsed)
      .select("*")
      .single();

    if (error) throw error;

    return NextResponse.json(
      {
        course: {
          ...(data as Course),
          assignment_count: 0,
          pending_count: 0,
          note_count: 0,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    return handleRouteError(err);
  }
}
