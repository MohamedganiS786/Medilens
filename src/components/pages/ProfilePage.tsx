import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";
import { updateMyProfile } from "@/lib/auth.functions";
import { useMe } from "@/components/DashboardLayout";
import { CardSkeleton } from "@/components/ui-bits";

export function ProfilePage({ isDoctor = false }: { isDoctor?: boolean }) {
  const { data: me, isLoading } = useMe();
  const queryClient = useQueryClient();
  const saveProfile = useServerFn(updateMyProfile);

  const [form, setForm] = useState({
    full_name: "",
    phone: "",
    specialization: "",
    date_of_birth: "",
    gender: "",
  });

  useEffect(() => {
    if (me?.profile) {
      setForm({
        full_name: me.profile.full_name ?? "",
        phone: me.profile.phone ?? "",
        specialization: me.profile.specialization ?? "",
        date_of_birth: me.profile.date_of_birth ?? "",
        gender: me.profile.gender ?? "",
      });
    }
  }, [me?.profile]);

  const mutation = useMutation({
    mutationFn: () =>
      saveProfile({
        data: {
          full_name: form.full_name,
          phone: form.phone || null,
          specialization: isDoctor ? form.specialization || null : null,
          date_of_birth: form.date_of_birth || null,
          gender: form.gender || null,
        },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["me"] });
      toast.success("Profile updated");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading) return <CardSkeleton className="h-96 max-w-2xl" />;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="glass-card rounded-2xl p-6 md:p-8">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/15 font-display text-2xl font-bold text-primary">
            {(me?.profile?.full_name || "U").charAt(0).toUpperCase()}
          </span>
          <div>
            <h2 className="text-xl font-bold text-foreground">{me?.profile?.full_name}</h2>
            <p className="text-sm text-muted-foreground">{me?.profile?.email}</p>
          </div>
        </div>

        <form
          className="mt-8 space-y-5"
          onSubmit={(e) => {
            e.preventDefault();
            mutation.mutate();
          }}
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Full name</label>
            <input
              className="input-base"
              value={form.full_name}
              onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
              maxLength={100}
              required
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Phone</label>
              <input
                className="input-base"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                maxLength={30}
                placeholder="+1 555 000 0000"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Gender</label>
              <select
                className="input-base"
                value={form.gender}
                onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}
              >
                <option value="">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Date of birth</label>
              <input
                type="date"
                className="input-base"
                value={form.date_of_birth}
                onChange={(e) => setForm((f) => ({ ...f, date_of_birth: e.target.value }))}
              />
            </div>
            {isDoctor && (
              <div>
                <label className="mb-1.5 block text-sm font-medium text-foreground">Specialization</label>
                <input
                  className="input-base"
                  value={form.specialization}
                  onChange={(e) => setForm((f) => ({ ...f, specialization: e.target.value }))}
                  maxLength={100}
                  placeholder="e.g. Cardiology"
                />
              </div>
            )}
          </div>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:opacity-90 disabled:opacity-60"
          >
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Save changes
          </button>
        </form>
      </div>
    </div>
  );
}
