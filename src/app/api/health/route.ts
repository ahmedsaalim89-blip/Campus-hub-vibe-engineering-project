import { NextResponse } from "next/server";
import { getSupabaseClient, getSupabaseConfig, isMissingTableError } from "@/lib/supabase";
import { getOpenRouterConfig } from "@/lib/openrouter";
import type { HealthStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const supaCfg = getSupabaseConfig();
  const orCfg = getOpenRouterConfig();

  let host: string | undefined;
  if (supaCfg.url) {
    try {
      host = new URL(supaCfg.url).host;
    } catch {
      host = undefined;
    }
  }

  const supabaseStatus: HealthStatus["supabase"] = {
    configured: supaCfg.configured,
    connected: false,
    schema_ready: false,
    message: "",
    host,
  };

  if (!supaCfg.configured) {
    supabaseStatus.message =
      "Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY (or SUPABASE_SECRET_KEY) in .env.local.";
  } else {
    try {
      const supabase = getSupabaseClient();
      const checks = await Promise.all(
        ["courses", "assignments", "notes", "chat_messages"].map(async (table) => {
          const res = await supabase.from(table).select("id").limit(1);
          return { table, error: res.error };
        })
      );

      const missingTables = checks
        .filter((c) => c.error && isMissingTableError(c.error))
        .map((c) => c.table);
      const otherError = checks.find((c) => c.error && !isMissingTableError(c.error));

      if (otherError?.error) {
        supabaseStatus.connected = false;
        supabaseStatus.schema_ready = false;
        supabaseStatus.message = `Supabase error: ${otherError.error.message}`;
      } else if (missingTables.length > 0) {
        supabaseStatus.connected = true;
        supabaseStatus.schema_ready = false;
        supabaseStatus.message = `Connected to Supabase, but missing table(s): ${missingTables.join(", ")}. Run supabase/schema.sql in your Supabase SQL Editor.`;
      } else {
        supabaseStatus.connected = true;
        supabaseStatus.schema_ready = true;
        supabaseStatus.message = "Connected to Supabase and schema is ready.";
      }
    } catch (err) {
      supabaseStatus.connected = false;
      supabaseStatus.schema_ready = false;
      supabaseStatus.message =
        err instanceof Error ? err.message : "Failed to connect to Supabase.";
    }
  }

  const status: HealthStatus = {
    supabase: supabaseStatus,
    openrouter: {
      configured: orCfg.configured,
      model: orCfg.model,
      message: orCfg.configured
        ? `Ready using model ${orCfg.model}.`
        : "Set OPENROUTER_API_KEY in .env.local to enable AI chat.",
    },
  };

  return NextResponse.json(status);
}
