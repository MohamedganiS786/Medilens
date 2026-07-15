import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { MEDICAL_DISCLAIMER } from "./medilens-types";

interface AnalysisJson {
  ocr_text: string;
  summary: string;
  detected_conditions: string[];
  abnormal_values: { name: string; value: string; expected: string; note: string }[];
  parameters: { name: string; value: string; unit: string; normal_range: string; status: string }[];
  severity: string;
  risk_level: string;
  explanation: string;
  diet_suggestions: string[];
  lifestyle_suggestions: string[];
  next_steps: string[];
}

const ANALYSIS_PROMPT = `You are a medical report analysis AI. Carefully read the attached medical report (perform OCR if it is an image or scanned document) and return ONLY a valid JSON object — no markdown, no code fences, no commentary — with exactly these keys:
{
  "ocr_text": "full extracted text of the report",
  "summary": "2-3 sentence clinical summary",
  "detected_conditions": ["condition names detected or suggested by the values"],
  "abnormal_values": [{"name": "...", "value": "...", "expected": "...", "note": "short note"}],
  "parameters": [{"name": "...", "value": "...", "unit": "...", "normal_range": "...", "status": "normal|high|low|abnormal"}],
  "severity": "None|Mild|Moderate|Severe",
  "risk_level": "Low|Medium|High",
  "explanation": "patient-friendly explanation in simple language, 3-6 sentences",
  "diet_suggestions": ["..."],
  "lifestyle_suggestions": ["..."],
  "next_steps": ["recommended next steps"]
}
If the document is not a medical report, still return the JSON with ocr_text filled, empty arrays, severity "None", risk_level "Low", and explain in "explanation" that it does not appear to be a medical report.`;

export const analyzeReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ reportId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: report, error } = await supabase
      .from("reports")
      .select("*")
      .eq("id", data.reportId)
      .eq("patient_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!report) throw new Error("Report not found");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Idempotency: if analysis exists, return it.
    const { data: existing } = await supabase
      .from("ai_analyses")
      .select("*")
      .eq("report_id", report.id)
      .maybeSingle();
    if (existing) return { analysis: existing };

    await supabaseAdmin.from("reports").update({ status: "processing" }).eq("id", report.id);

    try {
      // Download file and inline as base64 for the AI model.
      const { data: blob, error: dlError } = await supabaseAdmin.storage
        .from("reports")
        .download(report.file_path);
      if (dlError || !blob) throw new Error("Could not read the uploaded file.");
      const buf = Buffer.from(await blob.arrayBuffer());
      const base64 = buf.toString("base64");

      const { callGateway, extractJson } = await import("./ai-gateway.server");

      const isPdf = report.file_type === "application/pdf";
      const userContent = isPdf
        ? [
            { type: "text" as const, text: ANALYSIS_PROMPT },
            {
              type: "file" as const,
              file: {
                filename: "report.pdf",
                file_data: `data:application/pdf;base64,${base64}`,
              },
            },
          ]
        : [
            { type: "text" as const, text: ANALYSIS_PROMPT },
            {
              type: "image_url" as const,
              image_url: { url: `data:${report.file_type};base64,${base64}` },
            },
          ];

      const raw = await callGateway(
        [
          { role: "system", content: "You are a precise medical document analysis engine. Output strictly valid JSON." },
          { role: "user", content: userContent },
        ],
        { temperature: 0.2, json: true },
      );

      const parsed = extractJson<AnalysisJson>(raw);

      const { data: analysis, error: insError } = await supabaseAdmin
        .from("ai_analyses")
        .insert({
          report_id: report.id,
          ocr_text: parsed.ocr_text ?? "",
          summary: parsed.summary ?? "",
          detected_conditions: parsed.detected_conditions ?? [],
          abnormal_values: parsed.abnormal_values ?? [],
          parameters: parsed.parameters ?? [],
          severity: parsed.severity ?? "None",
          risk_level: parsed.risk_level ?? "Low",
          explanation: parsed.explanation ?? "",
          diet_suggestions: parsed.diet_suggestions ?? [],
          lifestyle_suggestions: parsed.lifestyle_suggestions ?? [],
          next_steps: parsed.next_steps ?? [],
          disclaimer: MEDICAL_DISCLAIMER,
        })
        .select("*")
        .single();
      if (insError) throw new Error(insError.message);

      // Auto-assign the least-loaded doctor.
      let assignedDoctorId: string | null = null;
      const { data: doctorRoles } = await supabaseAdmin
        .from("user_roles")
        .select("user_id")
        .eq("role", "doctor");
      const doctorIds = (doctorRoles ?? []).map((d) => d.user_id);
      if (doctorIds.length > 0) {
        const { data: openReports } = await supabaseAdmin
          .from("reports")
          .select("doctor_id")
          .in("doctor_id", doctorIds)
          .in("status", ["ai_completed", "processing", "uploaded"]);
        const load = new Map<string, number>(doctorIds.map((id) => [id, 0]));
        for (const r of openReports ?? []) {
          if (r.doctor_id) load.set(r.doctor_id, (load.get(r.doctor_id) ?? 0) + 1);
        }
        assignedDoctorId = [...load.entries()].sort((a, b) => a[1] - b[1])[0][0];
      }

      await supabaseAdmin
        .from("reports")
        .update({ status: "ai_completed", doctor_id: assignedDoctorId })
        .eq("id", report.id);

      const notifications = [
        {
          user_id: userId,
          title: "AI analysis complete",
          message: `Your report "${report.title}" has been analyzed${assignedDoctorId ? " and assigned to a doctor for review" : ""}.`,
          type: "success",
        },
        ...(assignedDoctorId
          ? [
              {
                user_id: assignedDoctorId,
                title: "New report assigned",
                message: `A new report "${report.title}" is awaiting your review.`,
                type: "info",
              },
            ]
          : []),
      ];
      await supabaseAdmin.from("notifications").insert(notifications);

      return { analysis };
    } catch (err) {
      await supabaseAdmin.from("reports").update({ status: "uploaded" }).eq("id", report.id);
      const message = err instanceof Error ? err.message : "Analysis failed";
      console.error("[analyzeReport]", message);
      throw new Error(message);
    }
  });
