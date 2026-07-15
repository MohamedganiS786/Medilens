import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import type { AppRole, MeContext } from "./medilens-types";

export const getMyContext = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MeContext> => {
    const { supabase, userId } = context;
    const [{ data: roles }, { data: profile }] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", userId),
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    ]);

    const roleList = (roles ?? []).map((r) => r.role as AppRole);
    const role: AppRole = roleList.includes("admin")
      ? "admin"
      : roleList.includes("doctor")
        ? "doctor"
        : "patient";

    return { userId, role, profile: profile ?? null };
  });

const profileSchema = z.object({
  full_name: z.string().trim().min(1, "Name is required").max(100),
  phone: z.string().trim().max(30).nullable().optional(),
  specialization: z.string().trim().max(100).nullable().optional(),
  date_of_birth: z.string().nullable().optional(),
  gender: z.string().max(20).nullable().optional(),
});

export const updateMyProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => profileSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: data.full_name,
        phone: data.phone ?? null,
        specialization: data.specialization ?? null,
        date_of_birth: data.date_of_birth || null,
        gender: data.gender ?? null,
      })
      .eq("id", userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
