import { useState } from "react";
import { toast } from "sonner";
import { KeyRound, Loader2, Moon, Sun } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export function SettingsPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Password updated");
      setPassword("");
      setConfirm("");
    }
  }

  function setTheme(dark: boolean) {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("medilens-theme", dark ? "dark" : "light");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section className="glass-card rounded-2xl p-6">
        <h3 className="text-base font-bold text-foreground">Appearance</h3>
        <p className="mt-1 text-sm text-muted-foreground">Choose your preferred theme.</p>
        <div className="mt-4 flex gap-3">
          <button
            onClick={() => setTheme(false)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Sun className="h-4 w-4" /> Light
          </button>
          <button
            onClick={() => setTheme(true)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <Moon className="h-4 w-4" /> Dark
          </button>
        </div>
      </section>

      <section className="glass-card rounded-2xl p-6">
        <h3 className="flex items-center gap-2 text-base font-bold text-foreground">
          <KeyRound className="h-4 w-4 text-primary" /> Change Password
        </h3>
        <form className="mt-4 space-y-4" onSubmit={changePassword}>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">New password</label>
            <input
              type="password"
              className="input-base"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              maxLength={72}
              required
              autoComplete="new-password"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Confirm password</label>
            <input
              type="password"
              className="input-base"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              minLength={8}
              maxLength={72}
              required
              autoComplete="new-password"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:opacity-90 disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />} Update password
          </button>
        </form>
      </section>
    </div>
  );
}
