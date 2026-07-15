import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { ALLOWED_FILE_TYPES, MAX_FILE_SIZE, type ReportDto } from "./medilens-types";

// ---------- Dashboard ----------

export const getPatientDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: reports, error } = await supabase
      .from("reports")
      .select("id, title, status, created_at, doctor_id")
      .eq("patient_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    const all = reports ?? [];
    const stats = {
      total: all.length,
      pendingReview: all.filter((r) => r.status === "ai_completed").length,
      aiCompleted: all.filter((r) => r.status === "ai_completed" || r.status === "doctor_reviewed").length,
      doctorReviewed: all.filter((r) => r.status === "doctor_reviewed").length,
    };
    const statusCounts: Record<string, number> = {};
    for (const r of all) statusCounts[r.status] = (statusCounts[r.status] ?? 0) + 1;

    return { stats, recent: all.slice(0, 5), statusCounts };
  });

// ---------- Upload ----------

const uploadSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(150),
  fileName: z.string().trim().min(1).max(255),
  fileType: z.string().refine((t) => ALLOWED_FILE_TYPES.includes(t), "Only PDF, PNG and JPG files are allowed"),
  fileSize: z.number().int().positive().max(MAX_FILE_SIZE, "File must be 10 MB or smaller"),
  base64: z.string().min(1),
});

export const uploadReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => uploadSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const bytes = Buffer.from(data.base64, "base64");
    if (bytes.byteLength > MAX_FILE_SIZE) throw new Error("File must be 10 MB or smaller.");

    const safeName = data.fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
    const path = `patients/${userId}/${crypto.randomUUID()}-${safeName}`;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: uploadError } = await supabaseAdmin.storage
      .from("reports")
      .upload(path, bytes, { contentType: data.fileType, upsert: false });
    if (uploadError) {
      console.error("[uploadReport] storage error:", uploadError.message);
      throw new Error("Failed to store the file. Please try again.");
    }

    const { data: report, error } = await supabase
      .from("reports")
      .insert({
        patient_id: userId,
        title: data.title,
        file_path: path,
        file_type: data.fileType,
        file_size: data.fileSize,
        status: "uploaded",
      })
      .select("id")
      .single();
    if (error) {
      await supabaseAdmin.storage.from("reports").remove([path]);
      throw new Error(error.message);
    }

    return { reportId: report.id };
  });

// ---------- Reports list / detail / delete ----------

const listSchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.string().max(30).optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(50).default(10),
});

export const listMyReports = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => listSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    let query = supabase
      .from("reports")
      .select("*", { count: "exact" })
      .eq("patient_id", userId)
      .order("created_at", { ascending: false });

    if (data.search) query = query.ilike("title", `%${data.search}%`);
    if (data.status && data.status !== "all") {
      query = query.eq("status", data.status as "uploaded");
    }

    const from = (data.page - 1) * data.pageSize;
    const { data: reports, count, error } = await query.range(from, from + data.pageSize - 1);
    if (error) throw new Error(error.message);
    return { reports: (reports ?? []) as ReportDto[], total: count ?? 0 };
  });

export const getReportDetail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ reportId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase } = context;

    // RLS ensures only the patient, assigned doctor, or admin can read this.
    const { data: report, error } = await supabase
      .from("reports")
      .select("*")
      .eq("id", data.reportId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!report) throw new Error("Report not found");

    const [{ data: analysis }, { data: review }] = await Promise.all([
      supabase.from("ai_analyses").select("*").eq("report_id", report.id).maybeSingle(),
      supabase.from("doctor_reviews").select("*").eq("report_id", report.id).maybeSingle(),
    ]);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed } = await supabaseAdmin.storage
      .from("reports")
      .createSignedUrl(report.file_path, 3600);

    const [{ data: patientProfile }, { data: doctorProfile }] = await Promise.all([
      supabaseAdmin.from("profiles").select("full_name").eq("id", report.patient_id).maybeSingle(),
      report.doctor_id
        ? supabaseAdmin.from("profiles").select("full_name, specialization").eq("id", report.doctor_id).maybeSingle()
        : Promise.resolve({ data: null }),
    ]);

    return {
      report: {
        ...report,
        patient_name: patientProfile?.full_name ?? "",
        doctor_name: doctorProfile?.full_name ?? "",
      },
      analysis,
      review,
      fileUrl: signed?.signedUrl ?? null,
      doctorSpecialization: doctorProfile?.specialization ?? null,
    };
  });

export const deleteReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ reportId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: report, error } = await supabase
      .from("reports")
      .select("id, file_path, patient_id")
      .eq("id", data.reportId)
      .eq("patient_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!report) throw new Error("Report not found");

    const { error: delError } = await supabase.from("reports").delete().eq("id", report.id);
    if (delError) throw new Error(delError.message);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.storage.from("reports").remove([report.file_path]);
    return { ok: true };
  });
