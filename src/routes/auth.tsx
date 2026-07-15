import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Loader2, Stethoscope, User } from "lucide-react";
import { Logo } from "@/components/Logo";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";

type Mode = "login" | "register" | "forgot";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { mode?: Mode } => ({
    mode: search.mode === "register" || search.mode === "forgot" ? (search.mode as Mode) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in — MediLens" },
      { name: "description", content: "Sign in or create your MediLens account to analyze medical reports with AI." },
      { property: "og:title", content: "Sign in — MediLens" },
      { property: "og:description", content: "Access your MediLens health dashboard." },
    ],
  }),
  component: AuthPage,
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email").max(255),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
});

const registerSchema = loginSchema.extend({
  full_name: z.string().trim().min(1, "Full name is required").max(100),
  role: z.enum(["patient", "doctor"]),
  specialization: z.string().trim().max(100).optional(),
});

function AuthPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const [mode, setMode] = useState<Mode>(search.mode ?? "login");
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState<"patient" | "doctor">("patient");
  const [form, setForm] = useState({
    email: "",
    password: "",
    full_name: "",
    specialization: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});

    if (mode === "forgot") {
      const parsed = z.string().trim().email().safeParse(form.email);
      if (!parsed.success) return setErrors({ email: "Enter a valid email" });
      setLoading(true);
      const { error } = await supabase.auth.resetPasswordForEmail(parsed.data, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setLoading(false);
      if (error) return toast.error(error.message);
      toast.success("Password reset link sent. Check your email.");
      setMode("login");
      return;
    }

    if (mode === "login") {
      const parsed = loginSchema.safeParse(form);
      if (!parsed.success) {
        return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path[0], i.message])));
      }
      setLoading(true);
      const { error } = await supabase.auth.signInWithPassword(parsed.data);
      setLoading(false);
      if (error) {
        return toast.error(
          error.message.includes("Invalid login")
            ? "Invalid email or password."
            : error.message,
        );
      }
      toast.success("Welcome back!");
      navigate({ to: "/dashboard", replace: true });
      return;
    }

    // register
    const parsed = registerSchema.safeParse({ ...form, role });
    if (!parsed.success) {
      return setErrors(Object.fromEntries(parsed.error.issues.map((i) => [i.path[0], i.message])));
    }
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: parsed.data.full_name,
          role: parsed.data.role,
          specialization: role === "doctor" ? parsed.data.specialization || null : null,
        },
      },
    });
    setLoading(false);
    if (error) {
      return toast.error(
        error.message.includes("already registered")
          ? "This email is already registered. Try signing in."
          : error.message,
      );
    }
    if (data.session) {
      navigate({ to: "/dashboard", replace: true });
    } else {
      toast.success("Account created! Check your email to verify your account, then sign in.");
      setMode("login");
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center gradient-soft px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <Link to="/" className="mb-8 flex items-center justify-center gap-2">
          <Logo className="h-10 w-10 rounded-xl" />
          <span className="font-display text-2xl font-bold text-foreground">MediLens</span>
        </Link>

        <div className="glass-card rounded-3xl p-8">
          <h1 className="text-2xl font-bold text-foreground">
            {mode === "login" ? "Welcome back" : mode === "register" ? "Create your account" : "Reset password"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {mode === "login"
              ? "Sign in to your health dashboard"
              : mode === "register"
                ? "Join as a patient or doctor"
                : "We'll email you a reset link"}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "register" && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {(
                    [
                      { value: "patient", label: "Patient", icon: User },
                      { value: "doctor", label: "Doctor", icon: Stethoscope },
                    ] as const
                  ).map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => setRole(r.value)}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-colors ${
                        role === r.value
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border bg-card text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      <r.icon className="h-4 w-4" /> {r.label}
                    </button>
                  ))}
                </div>
                <Field
                  label="Full name"
                  error={errors.full_name}
                  input={
                    <input
                      value={form.full_name}
                      onChange={set("full_name")}
                      placeholder="Jane Doe"
                      className="input-base"
                      maxLength={100}
                    />
                  }
                />
                {role === "doctor" && (
                  <Field
                    label="Specialization"
                    error={errors.specialization}
                    input={
                      <input
                        value={form.specialization}
                        onChange={set("specialization")}
                        placeholder="e.g. Cardiologist"
                        className="input-base"
                        maxLength={100}
                      />
                    }
                  />
                )}
              </>
            )}

            <Field
              label="Email"
              error={errors.email}
              input={
                <input
                  type="email"
                  value={form.email}
                  onChange={set("email")}
                  placeholder="you@example.com"
                  className="input-base"
                  maxLength={255}
                />
              }
            />

            {mode !== "forgot" && (
              <Field
                label="Password"
                error={errors.password}
                input={
                  <input
                    type="password"
                    value={form.password}
                    onChange={set("password")}
                    placeholder="••••••••"
                    className="input-base"
                    maxLength={100}
                  />
                }
              />
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "login" ? "Sign in" : mode === "register" ? "Create account" : "Send reset link"}
            </button>
          </form>

          <div className="mt-6 space-y-2 text-center text-sm text-muted-foreground">
            {mode === "login" && (
              <>
                <button onClick={() => setMode("forgot")} className="block w-full hover:text-foreground">
                  Forgot your password?
                </button>
                <p>
                  New to MediLens?{" "}
                  <button onClick={() => setMode("register")} className="font-semibold text-primary hover:underline">
                    Create account
                  </button>
                </p>
              </>
            )}
            {mode === "register" && (
              <p>
                Already have an account?{" "}
                <button onClick={() => setMode("login")} className="font-semibold text-primary hover:underline">
                  Sign in
                </button>
              </p>
            )}
            {mode === "forgot" && (
              <button onClick={() => setMode("login")} className="font-semibold text-primary hover:underline">
                Back to sign in
              </button>
            )}
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Designed and Developed by{" "}
          <span className="bg-clip-text font-bold text-transparent gradient-hero">Team TensorTech</span>
        </p>
      </motion.div>
    </div>
  );
}

function Field({ label, error, input }: { label: string; error?: string; input: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-foreground">{label}</label>
      {input}
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
