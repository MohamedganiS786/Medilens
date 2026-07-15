import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const getChatHistory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("chat_messages")
      .select("id, role, content, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: true })
      .limit(200);
    if (error) throw new Error(error.message);
    return { messages: data ?? [] };
  });

export const clearChat = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase.from("chat_messages").delete().eq("user_id", userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const sendChatMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ message: z.string().trim().min(1).max(2000) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // Build grounding context: ONLY the user's reports, analyses, and doctor reviews.
    const { data: reports } = await supabase
      .from("reports")
      .select("id, title, status, created_at")
      .eq("patient_id", userId)
      .order("created_at", { ascending: false })
      .limit(10);

    const reportIds = (reports ?? []).map((r) => r.id);
    const [{ data: analyses }, { data: reviews }] = await Promise.all([
      reportIds.length
        ? supabase
            .from("ai_analyses")
            .select(
              "report_id, summary, detected_conditions, abnormal_values, severity, risk_level, explanation, diet_suggestions, lifestyle_suggestions, next_steps",
            )
            .in("report_id", reportIds)
        : Promise.resolve({ data: [] }),
      reportIds.length
        ? supabase
            .from("doctor_reviews")
            .select("report_id, diagnosis, medicines, recommendations, diet_plan, follow_up_date, status")
            .in("report_id", reportIds)
        : Promise.resolve({ data: [] }),
    ]);

    const contextBlocks = (reports ?? []).map((r) => {
      const a = (analyses ?? []).find((x) => x.report_id === r.id);
      const rev = (reviews ?? []).find((x) => x.report_id === r.id);
      return [
        `REPORT: "${r.title}" (status: ${r.status}, uploaded: ${r.created_at.slice(0, 10)})`,
        a
          ? `AI ANALYSIS: summary: ${a.summary}. conditions: ${JSON.stringify(a.detected_conditions)}. abnormal values: ${JSON.stringify(a.abnormal_values)}. severity: ${a.severity}, risk: ${a.risk_level}. explanation: ${a.explanation}. diet: ${JSON.stringify(a.diet_suggestions)}. lifestyle: ${JSON.stringify(a.lifestyle_suggestions)}. next steps: ${JSON.stringify(a.next_steps)}.`
          : "AI ANALYSIS: not yet available.",
        rev
          ? `DOCTOR REVIEW (${rev.status}): diagnosis: ${rev.diagnosis}. medicines: ${rev.medicines ?? "—"}. recommendations: ${rev.recommendations ?? "—"}. diet plan: ${rev.diet_plan ?? "—"}. follow-up: ${rev.follow_up_date ?? "—"}.`
          : "DOCTOR REVIEW: not yet available.",
      ].join("\n");
    });

    const systemPrompt = `You are the MediLens AI health assistant. You must answer ONLY using the patient's medical data provided below (their uploaded reports, OCR results, AI analyses, doctor diagnoses and recommendations).
Rules:
- If the question cannot be answered from this data, say so politely and suggest uploading a report or asking their doctor.
- Never invent lab values, diagnoses, or medications not present in the data.
- Be warm, clear, and use simple language. Use markdown formatting (lists, bold) when helpful.
- Always remind the user that this is not a substitute for professional medical advice when giving health guidance.

PATIENT MEDICAL DATA:
${contextBlocks.length ? contextBlocks.join("\n\n---\n\n") : "No reports uploaded yet."}`;

    const { data: history } = await supabase
      .from("chat_messages")
      .select("role, content")
      .eq("user_id", userId)
      .order("created_at", { ascending: true })
      .limit(30);

    const { callGateway, GatewayError } = await import("./ai-gateway.server");

    let reply: string;
    try {
      reply = await callGateway([
        { role: "system", content: systemPrompt },
        ...(history ?? []).map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
        { role: "user", content: data.message },
      ]);
    } catch (err) {
      if (err instanceof GatewayError) throw new Error(err.message);
      throw new Error("The AI assistant is unavailable right now. Please try again.");
    }

    const { error: insErr } = await supabase.from("chat_messages").insert([
      { user_id: userId, role: "user", content: data.message },
      { user_id: userId, role: "assistant", content: reply },
    ]);
    if (insErr) console.error("[sendChatMessage] failed to persist:", insErr.message);

    return { reply };
  });
