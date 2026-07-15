import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  Activity,
  Brain,
  FileScan,
  MessageSquareText,
  ShieldCheck,
  Stethoscope,
  Upload,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import heroImage from "@/assets/hero-medical.jpg";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MediLens — AI-Powered Medical Report Analysis" },
      {
        name: "description",
        content:
          "Upload lab reports, get instant AI analysis with plain-language explanations, and have licensed doctors review your results — all in one secure platform.",
      },
    ],
  }),
  component: Landing,
});

const features = [
  {
    icon: FileScan,
    title: "Smart Report Scanning",
    desc: "Upload PDF or image reports. Our AI extracts every value with medical-grade OCR.",
  },
  {
    icon: Brain,
    title: "AI Medical Analysis",
    desc: "Detected conditions, abnormal values, severity and risk level — explained in plain language.",
  },
  {
    icon: Stethoscope,
    title: "Doctor Review",
    desc: "Every report is assigned to a doctor for diagnosis, medicines, and a personalized plan.",
  },
  {
    icon: MessageSquareText,
    title: "AI Health Assistant",
    desc: "Chat about your reports 24/7. Answers grounded strictly in your own medical records.",
  },
  {
    icon: Activity,
    title: "Health Dashboards",
    desc: "Track reports, reviews and progress with beautiful, real-time dashboards.",
  },
  {
    icon: ShieldCheck,
    title: "Private & Secure",
    desc: "Role-based access, encrypted storage, and strict data isolation for every patient.",
  },
];

const steps = [
  { n: "01", t: "Upload your report", d: "PDF, PNG or JPG — up to 10 MB." },
  { n: "02", t: "AI analyzes it", d: "OCR extraction, abnormal values, risk level and diet advice." },
  { n: "03", t: "Doctor reviews", d: "A doctor confirms the diagnosis and prescribes next steps." },
  { n: "04", t: "Chat & track", d: "Ask the AI assistant anything about your results." },
];

function Landing() {
  return (
    <div className="min-h-screen gradient-soft">
      {/* Nav */}
      <header className="sticky top-0 z-40 glass-card border-x-0 border-t-0 rounded-none">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <Logo className="h-9 w-9 rounded-xl" />
            <span className="font-display text-xl font-bold text-foreground">MediLens</span>
          </Link>
          <div className="flex items-center gap-3">
            <Link
              to="/auth"
              search={{ mode: "login" }}
              className="rounded-xl px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              Sign in
            </Link>
            <Link
              to="/auth"
              search={{ mode: "register" }}
              className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-glow transition-transform hover:scale-[1.02]"
            >
              Get started
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-16 lg:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-primary">
            <Sparkles className="h-3.5 w-3.5" /> AI-powered healthcare
          </span>
          <h1 className="mt-5 text-4xl font-bold leading-tight text-foreground md:text-5xl lg:text-6xl">
            Understand your <span className="bg-clip-text text-transparent gradient-hero">medical reports</span> in seconds
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted-foreground">
            MediLens turns confusing lab reports into clear insights — AI analysis, abnormal value
            detection, and real doctor reviews, all in one place.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/auth"
              search={{ mode: "register" }}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition-transform hover:scale-[1.02]"
            >
              <Upload className="h-4 w-4" /> Upload your first report
            </Link>
            <Link
              to="/auth"
              search={{ mode: "login" }}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
            >
              Sign in <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-6 text-xs text-muted-foreground">
            For patients, doctors and healthcare teams. Not a substitute for professional medical advice.
          </p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.15 }}
          className="relative"
        >
          <div className="absolute inset-0 -z-10 rounded-3xl gradient-hero opacity-20 blur-3xl" />
          <img
            src={heroImage}
            alt="MediLens AI medical report analysis dashboard"
            width={1408}
            height={1024}
            className="rounded-3xl shadow-card"
          />
        </motion.div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="text-center text-3xl font-bold text-foreground">
          Everything your health data needs
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-muted-foreground">
          A complete pipeline from upload to doctor-approved recommendations.
        </p>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.06 }}
              className="glass-card rounded-2xl p-6"
            >
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <f.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-foreground">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="glass-card rounded-3xl p-8 md:p-12">
          <h2 className="text-3xl font-bold text-foreground">How it works</h2>
          <div className="mt-10 grid gap-8 md:grid-cols-4">
            {steps.map((s) => (
              <div key={s.n}>
                <span className="font-display text-3xl font-bold text-secondary">{s.n}</span>
                <h3 className="mt-2 font-semibold text-foreground">{s.t}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-6 py-16">
        <div className="rounded-3xl gradient-hero p-10 text-center md:p-16">
          <h2 className="text-3xl font-bold text-primary-foreground md:text-4xl">
            Take control of your health today
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-primary-foreground/85">
            Join MediLens as a patient or doctor and experience AI-assisted healthcare.
          </p>
          <Link
            to="/auth"
            search={{ mode: "register" }}
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-card px-8 py-3 text-sm font-semibold text-foreground shadow-card transition-transform hover:scale-[1.03]"
          >
            Create free account <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-border py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-sm text-muted-foreground md:flex-row">
          <span>© {new Date().getFullYear()} MediLens. All rights reserved.</span>
          <span>AI insights are informational and not a medical diagnosis.</span>
        </div>
        <div className="mx-auto mt-4 max-w-6xl px-6 text-center text-xs text-muted-foreground">
          Designed and Developed by{" "}
          <span className="bg-clip-text font-bold text-transparent gradient-hero">Team TensorTech</span>
        </div>
      </footer>
    </div>
  );
}
