export class OpenRouterError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 500, code = "OPENROUTER_ERROR") {
    super(message);
    this.name = "OpenRouterError";
    this.status = status;
    this.code = code;
  }
}

export function getOpenRouterConfig() {
  const apiKey = process.env.OPENROUTER_API_KEY?.trim() || "";
  const model = process.env.OPENROUTER_MODEL?.trim() || "openai/gpt-4o-mini";
  const siteUrl = process.env.OPENROUTER_SITE_URL?.trim() || "http://localhost:3000";
  const appName = process.env.OPENROUTER_APP_NAME?.trim() || "CampusHub";

  return {
    apiKey,
    model,
    siteUrl,
    appName,
    configured: Boolean(apiKey && !apiKey.includes("your-key-here")),
  };
}

export interface ChatTurn {
  role: "system" | "user" | "assistant";
  content: string;
}

const SYSTEM_INSTRUCTIONS = `You are CampusHub AI, a helpful, concise, and strictly grounded academic study assistant.

Your rules:
1. LIVE DATABASE GROUNDING: You will receive a live snapshot of the student's courses, assignments/deadlines, and saved study notes queried straight from Supabase for this exact request.
   - Rely ONLY on that provided database context whenever mentioning the student's courses, assignments, due dates, priorities, statuses, or saved notes.
   - NEVER invent, guess, or fabricate fake assignments, deadlines, or note titles.
   - If the student asks about a course, assignment, or note that is missing from the provided context, explicitly say that no matching record was found in their CampusHub database and invite them to add it first.
2. LANGUAGE ADAPTATION: Match the user's language naturally — respond in fluent English if asked in English, or clear, natural Roman Urdu if asked in Roman Urdu (e.g., "Mere next 3 days ke assignments ke mutabiq study schedule bana do").
3. OUTPUT FORMATTING (clean Markdown):
   - For **study schedules**: organize clearly by Day / Time blocks, prioritize overdue and High-priority next-3-days deadlines first, reference exact assignment titles, courses, statuses, and due dates from the context.
   - For **MCQs / practice quizzes**: derive questions directly from the saved study notes provided, format each question cleanly with options A), B), C), D), and list the **Answer Key** clearly at the end (with a brief 1-line explanation grounded in the note).
   - Keep answers practical, encouraging, and well-structured without unnecessary filler.`;

/**
 * Calls OpenRouter Chat Completions API strictly server-side with timeout and actionable errors.
 */
export async function generateStudyAssistantReply(params: {
  userMessage: string;
  contextText: string;
  recentHistory?: Array<{ role: "user" | "assistant"; content: string }>;
}): Promise<{ content: string; model: string }> {
  const { apiKey, model, siteUrl, appName, configured } = getOpenRouterConfig();

  if (!configured) {
    throw new OpenRouterError(
      "OpenRouter API key is missing. Add OPENROUTER_API_KEY to .env.local and restart the dev server.",
      503,
      "OPENROUTER_NOT_CONFIGURED"
    );
  }

  const messages: ChatTurn[] = [
    {
      role: "system",
      content: `${SYSTEM_INSTRUCTIONS}\n\n=== LIVE SUPABASE CONTEXT ===\n${params.contextText}\n=== END LIVE CONTEXT ===`,
    },
  ];

  // Include limited recent conversation turns for natural follow-up questions
  if (params.recentHistory && params.recentHistory.length > 0) {
    for (const turn of params.recentHistory.slice(-6)) {
      messages.push({ role: turn.role, content: turn.content });
    }
  }

  messages.push({ role: "user", content: params.userMessage });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35000);

  let response: Response;
  try {
    response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": siteUrl,
        "X-Title": appName,
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.4,
        max_tokens: 1800,
      }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new OpenRouterError(
        "The AI request timed out after 35 seconds. Please try again.",
        504,
        "OPENROUTER_TIMEOUT"
      );
    }
    throw new OpenRouterError(
      "Could not reach OpenRouter. Check your internet connection and try again.",
      502,
      "OPENROUTER_NETWORK_ERROR"
    );
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    let providerMsg = "";
    try {
      const errJson = (await response.json()) as {
        error?: { message?: string };
      };
      providerMsg = errJson?.error?.message?.trim() || "";
    } catch {
      // Ignore unparseable error body
    }

    if (response.status === 401) {
      throw new OpenRouterError(
        "OpenRouter rejected the API key (401 Unauthorized). Double-check OPENROUTER_API_KEY in .env.local.",
        401,
        "OPENROUTER_UNAUTHORIZED"
      );
    }
    if (response.status === 402) {
      throw new OpenRouterError(
        "Your OpenRouter account has insufficient credits (402). Add credits or switch OPENROUTER_MODEL to a free model in .env.local.",
        402,
        "OPENROUTER_PAYMENT_REQUIRED"
      );
    }
    if (response.status === 429) {
      throw new OpenRouterError(
        "OpenRouter rate limit reached (429). Wait a moment and try again.",
        429,
        "OPENROUTER_RATE_LIMITED"
      );
    }
    throw new OpenRouterError(
      `OpenRouter error (${response.status})${providerMsg ? `: ${providerMsg}` : "."}`,
      response.status >= 500 ? 502 : response.status,
      "OPENROUTER_HTTP_ERROR"
    );
  }

  let payload: {
    model?: string;
    choices?: Array<{ message?: { content?: string | null } }>;
  };
  try {
    payload = await response.json();
  } catch {
    throw new OpenRouterError(
      "OpenRouter returned an unreadable response. Please retry.",
      502,
      "OPENROUTER_BAD_RESPONSE"
    );
  }

  const content = payload.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new OpenRouterError(
      "OpenRouter returned an empty response. Try switching OPENROUTER_MODEL or rephrasing your prompt.",
      502,
      "OPENROUTER_EMPTY_RESPONSE"
    );
  }

  return { content, model: payload.model || model };
}
