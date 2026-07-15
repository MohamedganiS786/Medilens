import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const getDoctorDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;

    const [{ data: assigned }, { data: reviews }] = await Promise.all([
      supabase
        .from("reports")
        .select("id, title, status, created_at, patient_id")
        .eq("doctor_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("doctor_reviews")
        .select("id, created_at, status")
        .eq("doctor_id", userId),
    ]);

    const all = assigned ?? [];
    const revs = reviews ?? [];
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const stats = {
      pending: all.filter((r) => r.status === "ai_completed").length,
      todayReviews: revs.filter((r) => new Date(r.created_at) >= todayStart).length,
      completed: revs.length,
      totalPatients: new Set(all.map((r) => r.patient_id)).size,
    };

    // Reviews per day for the last 7 days
    const days: { day: string; reviews: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      days.push({
        day: d.toLocaleDateString("en-US", { weekday: "short" }),
        reviews: revs.filter((r) => {
          const t = new Date(r.created_at);
          return t >= d && t < next;
        }).length,
      });
    }

    return { stats, pendingReports: all.filter((r) => r.status === "ai_completed").slice(0, 5), chart: days };
  });

const listSchema = z.object({
  filter: z.enum(["pending", "completed", "all"]).default("all"),
  search: z.string().trim().max(100).optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(50).default(10),
});

export const listDoctorReports = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => listSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    let query = supabase
      .from("reports")
      .select("*", { count: "exact" })
      .eq("doctor_id", userId)
      .order("created_at", { ascending: false });

    if (data.filter === "pending") query = query.eq("status", "ai_completed");
    if (data.filter === "completed") query = query.in("status", ["doctor_reviewed", "rejected"]);
    if (data.search) query = query.ilike("title", `%${data.search}%`);

    const from = (data.page - 1) * data.pageSize;
    const { data: reports, count, error } = await query.range(from, from + data.pageSize - 1);
    if (error) throw new Error(error.message);

    // Attach patient names (doctors may read profiles per RLS).
    const patientIds = [...new Set((reports ?? []).map((r) => r.patient_id))];
    const { data: profiles } = patientIds.length
      ? await supabase.from("profiles").select("id, full_name").in("id", patientIds)
      : { data: [] };
    const nameMap = new Map((profiles ?? []).map((p) => [p.id, p.full_name]));

    return {
      reports: (reports ?? []).map((r) => ({ ...r, patient_name: nameMap.get(r.patient_id) ?? "Patient" })),
      total: count ?? 0,
    };
  });

const reviewSchema = z.object({
  reportId: z.string().uuid(),
  diagnosis: z.string().trim().min(1, "Diagnosis is required").max(2000),
  medicines: z.string().trim().max(2000).optional(),
  recommendations: z.string().trim().max(2000).optional(),
  dietPlan: z.string().trim().max(2000).optional(),
  followUpDate: z.string().optional(),
  decision: z.enum(["approved", "rejected"]),
});

export const submitReview = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => reviewSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: report, error } = await supabase
      .from("reports")
      .select("id, title, patient_id, doctor_id")
      .eq("id", data.reportId)
      .eq("doctor_id", userId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!report) throw new Error("Report not found or not assigned to you");

    const { error: upsertError } = await supabase.from("doctor_reviews").upsert(
      {
        report_id: report.id,
        doctor_id: userId,
        diagnosis: data.diagnosis,
        medicines: data.medicines || null,
        recommendations: data.recommendations || null,
        diet_plan: data.dietPlan || null,
        follow_up_date: data.followUpDate || null,
        status: data.decision,
      },
      { onConflict: "report_id" },
    );
    if (upsertError) throw new Error(upsertError.message);

    const { error: statusError } = await supabase
      .from("reports")
      .update({ status: data.decision === "approved" ? "doctor_reviewed" : "rejected" })
      .eq("id", report.id);
    if (statusError) throw new Error(statusError.message);

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("notifications").insert({
      user_id: report.patient_id,
      title: data.decision === "approved" ? "Doctor review complete" : "Report needs attention",
      message:
        data.decision === "approved"
          ? `Your report "${report.title}" has been reviewed by your doctor. View the diagnosis and recommendations.`
          : `Your report "${report.title}" was rejected by the doctor. ${data.recommendations || "Please contact support or upload a clearer report."}`,
      type: data.decision === "approved" ? "success" : "warning",
    });

    return { ok: true };
  });

export const listDoctorPatients = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: reports, error } = await supabase
      .from("reports")
      .select("patient_id, status, created_at")
      .eq("doctor_id", userId);
    if (error) throw new Error(error.message);

    const byPatient = new Map<string, { count: number; latest: string; reviewed: number }>();
    for (const r of reports ?? []) {
      const cur = byPatient.get(r.patient_id) ?? { count: 0, latest: r.created_at, reviewed: 0 };
      cur.count += 1;
      if (r.created_at > cur.latest) cur.latest = r.created_at;
      if (r.status === "doctor_reviewed") cur.reviewed += 1;
      byPatient.set(r.patient_id, cur);
    }

    const ids = [...byPatient.keys()];
    const { data: profiles } = ids.length
      ? await supabase.from("profiles").select("id, full_name, email, phone, gender, date_of_birth").in("id", ids)
      : { data: [] };

    return {
      patients: (profiles ?? []).map((p) => ({
        ...p,
        reportCount: byPatient.get(p.id)?.count ?? 0,
        reviewedCount: byPatient.get(p.id)?.reviewed ?? 0,
        latestReport: byPatient.get(p.id)?.latest ?? null,
      })),
    };
  });
