import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import type { AppRole } from "./medilens-types";

async function assertAdmin(supabase: { rpc: Function }, userId: string) {
  const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!isAdmin) throw new Error("Forbidden: admin access required");
}

export const getAdminDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [{ data: roles }, { data: reports }] = await Promise.all([
      supabaseAdmin.from("user_roles").select("user_id, role"),
      supabaseAdmin.from("reports").select("id, status, created_at"),
    ]);

    const allRoles = roles ?? [];
    const allReports = reports ?? [];

    const stats = {
      totalPatients: allRoles.filter((r) => r.role === "patient").length,
      totalDoctors: allRoles.filter((r) => r.role === "doctor").length,
      reportsUploaded: allReports.length,
      reportsReviewed: allReports.filter((r) => r.status === "doctor_reviewed").length,
      pendingReports: allReports.filter((r) => r.status === "ai_completed" || r.status === "processing" || r.status === "uploaded").length,
    };

    // Uploads per day, last 14 days
    const series: { day: string; uploads: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      d.setHours(0, 0, 0, 0);
      const next = new Date(d);
      next.setDate(next.getDate() + 1);
      series.push({
        day: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        uploads: allReports.filter((r) => {
          const t = new Date(r.created_at);
          return t >= d && t < next;
        }).length,
      });
    }

    const statusCounts: Record<string, number> = {};
    for (const r of allReports) statusCounts[r.status] = (statusCounts[r.status] ?? 0) + 1;

    return { stats, series, statusCounts };
  });

const usersSchema = z.object({
  search: z.string().trim().max(100).optional(),
  role: z.enum(["all", "patient", "doctor", "admin"]).default("all"),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(50).default(10),
});

export const listUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => usersSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [{ data: profiles }, { data: roles }, { data: reports }] = await Promise.all([
      supabaseAdmin.from("profiles").select("*").order("created_at", { ascending: false }),
      supabaseAdmin.from("user_roles").select("user_id, role"),
      supabaseAdmin.from("reports").select("patient_id"),
    ]);

    const roleMap = new Map<string, AppRole>();
    for (const r of roles ?? []) {
      const existing = roleMap.get(r.user_id);
      if (!existing || r.role === "admin" || (r.role === "doctor" && existing === "patient")) {
        roleMap.set(r.user_id, r.role as AppRole);
      }
    }
    const reportCount = new Map<string, number>();
    for (const r of reports ?? []) reportCount.set(r.patient_id, (reportCount.get(r.patient_id) ?? 0) + 1);

    let users = (profiles ?? []).map((p) => ({
      ...p,
      role: roleMap.get(p.id) ?? ("patient" as AppRole),
      reportCount: reportCount.get(p.id) ?? 0,
    }));

    if (data.role !== "all") users = users.filter((u) => u.role === data.role);
    if (data.search) {
      const q = data.search.toLowerCase();
      users = users.filter(
        (u) => u.full_name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q),
      );
    }

    const total = users.length;
    const from = (data.page - 1) * data.pageSize;
    return { users: users.slice(from, from + data.pageSize), total };
  });

export const deleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    if (data.userId === context.userId) throw new Error("You cannot delete your own account.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: targetRoles } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", data.userId);
    if ((targetRoles ?? []).some((r) => r.role === "admin")) {
      throw new Error("Admin accounts cannot be deleted.");
    }

    // Clean up storage files for this user's reports.
    const { data: userReports } = await supabaseAdmin
      .from("reports")
      .select("file_path")
      .eq("patient_id", data.userId);
    const paths = (userReports ?? []).map((r) => r.file_path);
    if (paths.length) await supabaseAdmin.storage.from("reports").remove(paths);

    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const reportsSchema = z.object({
  search: z.string().trim().max(100).optional(),
  status: z.string().max(30).optional(),
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(50).default(10),
});

export const listAllReports = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => reportsSchema.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let query = supabaseAdmin
      .from("reports")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false });
    if (data.status && data.status !== "all") query = query.eq("status", data.status as "uploaded");
    if (data.search) query = query.ilike("title", `%${data.search}%`);

    const from = (data.page - 1) * data.pageSize;
    const { data: reports, count, error } = await query.range(from, from + data.pageSize - 1);
    if (error) throw new Error(error.message);

    const ids = [
      ...new Set([
        ...(reports ?? []).map((r) => r.patient_id),
        ...(reports ?? []).map((r) => r.doctor_id).filter(Boolean),
      ]),
    ] as string[];
    const { data: profiles } = ids.length
      ? await supabaseAdmin.from("profiles").select("id, full_name").in("id", ids)
      : { data: [] };
    const nameMap = new Map((profiles ?? []).map((p) => [p.id, p.full_name]));

    return {
      reports: (reports ?? []).map((r) => ({
        ...r,
        patient_name: nameMap.get(r.patient_id) ?? "Patient",
        doctor_name: r.doctor_id ? (nameMap.get(r.doctor_id) ?? "Doctor") : "",
      })),
      total: count ?? 0,
    };
  });

export const listDoctors = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: roles } = await supabaseAdmin.from("user_roles").select("user_id").eq("role", "doctor");
    const ids = (roles ?? []).map((r) => r.user_id);
    const { data: profiles } = ids.length
      ? await supabaseAdmin.from("profiles").select("id, full_name, specialization").in("id", ids)
      : { data: [] };
    return { doctors: profiles ?? [] };
  });

export const assignDoctor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ reportId: z.string().uuid(), doctorId: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: report, error } = await supabaseAdmin
      .from("reports")
      .select("id, title, patient_id")
      .eq("id", data.reportId)
      .maybeSingle();
    if (error || !report) throw new Error("Report not found");

    const { error: upError } = await supabaseAdmin
      .from("reports")
      .update({ doctor_id: data.doctorId })
      .eq("id", report.id);
    if (upError) throw new Error(upError.message);

    await supabaseAdmin.from("notifications").insert([
      {
        user_id: data.doctorId,
        title: "Report assigned to you",
        message: `An administrator assigned the report "${report.title}" to you for review.`,
        type: "info",
      },
      {
        user_id: report.patient_id,
        title: "Doctor assigned",
        message: `A doctor has been assigned to review your report "${report.title}".`,
        type: "info",
      },
    ]);

    return { ok: true };
  });
