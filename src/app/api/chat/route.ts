import { NextRequest, NextResponse } from "next/server";
import { getSupabaseClient } from "@/lib/supabase";
import { buildStudyContext } from "@/lib/context-builder";
import {
  generateStudyAssistantReply,
  getOpenRouterConfig,
  OpenRouterError,
} from "@/lib/openrouter";
import { chatRequestSchema } from "@/lib/validation";
import { handleRouteError, jsonError } from "@/lib/api-utils";
import type { ChatMessage } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("chat_messages")
      .select("*")
      .order("created_at", { ascending: true })
      .limit(100);

    if (error) throw error;

    return NextResponse.json({ messages: (data ?? []) as ChatMessage[] });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message } = chatRequestSchema.parse(body);

    const supabase = getSupabaseClient();
    const { model } = getOpenRouterConfig();

    // 1. Load fresh live context from Supabase on EVERY request
    const { contextText, summary } = await buildStudyContext(message, model);

    // 2. Fetch recent conversation turns for follow-up continuity
    const historyRes = await supabase
      .from("chat_messages")
      .select("role, content")
      .order("created_at", { ascending: false })
      .limit(6);

    if (historyRes.error) throw historyRes.error;

    const recentHistory = (historyRes.data ?? [])
      .reverse()
      .map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content as string,
      }));

    // 3. Call OpenRouter strictly server-side
    const aiResult = await generateStudyAssistantReply({
      userMessage: message,
      contextText,
      recentHistory,
    });

    const finalSummary = { ...summary, model: aiResult.model };

    // 4. Persist both turns in Supabase chat_messages
    const userInsert = await supabase
      .from("chat_messages")
      .insert({ role: "user", content: message, context_summary: null })
      .select("*")
      .single();
    if (userInsert.error) throw userInsert.error;

    const assistantInsert = await supabase
      .from("chat_messages")
      .insert({
        role: "assistant",
        content: aiResult.content,
        context_summary: finalSummary,
      })
      .select("*")
      .single();
    if (assistantInsert.error) throw assistantInsert.error;

    return NextResponse.json(
      {
        userMessage: userInsert.data as ChatMessage,
        assistantMessage: assistantInsert.data as ChatMessage,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof OpenRouterError) {
      return jsonError(err.message, err.status, { code: err.code });
    }
    return handleRouteError(err);
  }
}

export async function DELETE() {
  try {
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from("chat_messages")
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");

    if (error) throw error;

    return NextResponse.json({ cleared: true });
  } catch (err) {
    return handleRouteError(err);
  }
}
