import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import {
  Activity,
  AlertTriangle,
  Apple,
  ClipboardList,
  FileText,
  HeartPulse,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";
import { MEDICAL_DISCLAIMER } from "@/lib/medilens-types";
import type { AiAnalysisDto, DoctorReviewDto, MedicalParameter } from "@/lib/medilens-types";

function riskTone(risk: string | null) {
  switch ((risk ?? "").toLowerCase()) {
    case "high":
      return "bg-destructive/10 text-destructive";
    case "medium":
      return "bg-warning/15 text-warning-foreground dark:bg-warning/20 dark:text-warning";
    default:
      return "bg-success/10 text-success";
  }
}

function paramTone(status: string) {
  switch (status) {
    case "high":
    case "abnormal":
      return "text-destructive";
    case "low":
      return "text-warning-foreground dark:text-warning";
    default:
      return "text-success";
  }
}

export function AnalysisView({ analysis }: { analysis: AiAnalysisDto }) {
  const params = (analysis.parameters ?? []) as MedicalParameter[];
  return (
    <div className="space-y-6">
      {/* Summary + risk */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-2xl p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-lg font-bold text-foreground">
            <Activity className="h-5 w-5 text-primary" /> AI Summary
          </h3>
          <div className="flex gap-2">
            {analysis.severity && (
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                Severity: {analysis.severity}
              </span>
            )}
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${riskTone(analysis.risk_level)}`}>
              Risk: {analysis.risk_level ?? "Low"}
            </span>
          </div>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{analysis.summary}</p>
        {analysis.explanation && (
          <div className="mt-4 rounded-xl bg-primary/5 p-4 text-sm leading-relaxed text-foreground">
            {analysis.explanation}
          </div>
        )}
      </motion.section>

      {/* Detected conditions */}
      {analysis.detected_conditions.length > 0 && (
        <section className="glass-card rounded-2xl p-6">
          <h3 className="flex items-center gap-2 text-base font-bold text-foreground">
            <ShieldAlert className="h-5 w-5 text-accent" /> Detected Conditions
          </h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {analysis.detected_conditions.map((c) => (
              <span key={c} className="rounded-full bg-accent/10 px-3 py-1 text-xs font-semibold text-accent">
                {c}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Parameters table */}
      {params.length > 0 && (
        <section className="glass-card rounded-2xl p-6">
          <h3 className="flex items-center gap-2 text-base font-bold text-foreground">
            <ClipboardList className="h-5 w-5 text-primary" /> Extracted Parameters
          </h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="pb-2 pr-4">Parameter</th>
                  <th className="pb-2 pr-4">Value</th>
                  <th className="pb-2 pr-4">Normal Range</th>
                  <th className="pb-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {params.map((p, i) => (
                  <tr key={i} className="border-b border-border/50 last:border-0">
                    <td className="py-2.5 pr-4 font-medium text-foreground">{p.name}</td>
                    <td className="py-2.5 pr-4 text-muted-foreground">
                      {p.value} {p.unit}
                    </td>
                    <td className="py-2.5 pr-4 text-muted-foreground">{p.normal_range}</td>
                    <td className={`py-2.5 text-xs font-bold uppercase ${paramTone(p.status)}`}>{p.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Abnormal values */}
      {analysis.abnormal_values.length > 0 && (
        <section className="glass-card rounded-2xl border-warning/40 p-6">
          <h3 className="flex items-center gap-2 text-base font-bold text-foreground">
            <AlertTriangle className="h-5 w-5 text-warning-foreground dark:text-warning" /> Abnormal Values
          </h3>
          <div className="mt-3 space-y-3">
            {analysis.abnormal_values.map((v, i) => (
              <div key={i} className="rounded-xl bg-warning/10 p-4">
                <p className="text-sm font-semibold text-foreground">
                  {v.name}: {v.value}{" "}
                  <span className="font-normal text-muted-foreground">(expected {v.expected})</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{v.note}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Suggestions */}
      <div className="grid gap-6 md:grid-cols-2">
        {analysis.diet_suggestions.length > 0 && (
          <section className="glass-card rounded-2xl p-6">
            <h3 className="flex items-center gap-2 text-base font-bold text-foreground">
              <Apple className="h-5 w-5 text-success" /> Diet Suggestions
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {analysis.diet_suggestions.map((s, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-success" /> {s}
                </li>
              ))}
            </ul>
          </section>
        )}
        {analysis.lifestyle_suggestions.length > 0 && (
          <section className="glass-card rounded-2xl p-6">
            <h3 className="flex items-center gap-2 text-base font-bold text-foreground">
              <HeartPulse className="h-5 w-5 text-accent" /> Lifestyle Suggestions
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              {analysis.lifestyle_suggestions.map((s, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" /> {s}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {analysis.next_steps.length > 0 && (
        <section className="glass-card rounded-2xl p-6">
          <h3 className="flex items-center gap-2 text-base font-bold text-foreground">
            <Stethoscope className="h-5 w-5 text-primary" /> Recommended Next Steps
          </h3>
          <ol className="mt-3 space-y-2 text-sm text-muted-foreground">
            {analysis.next_steps.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[11px] font-bold text-primary">
                  {i + 1}
                </span>
                {s}
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* OCR text */}
      {analysis.ocr_text && (
        <details className="glass-card rounded-2xl p-6">
          <summary className="flex cursor-pointer items-center gap-2 text-base font-bold text-foreground">
            <FileText className="h-5 w-5 text-muted-foreground" /> Extracted Text (OCR)
          </summary>
          <pre className="mt-4 max-h-72 overflow-auto whitespace-pre-wrap rounded-xl bg-muted p-4 text-xs text-muted-foreground">
            {analysis.ocr_text}
          </pre>
        </details>
      )}

      <p className="rounded-xl border border-border bg-muted/50 p-4 text-xs leading-relaxed text-muted-foreground">
        ⚠️ {analysis.disclaimer || MEDICAL_DISCLAIMER}
      </p>
    </div>
  );
}

export function ReviewView({ review, doctorName }: { review: DoctorReviewDto; doctorName?: string }) {
  return (
    <section className="glass-card rounded-2xl border-success/40 p-6">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-lg font-bold text-foreground">
          <Stethoscope className="h-5 w-5 text-success" /> Doctor's Review
        </h3>
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            review.status === "approved" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
          }`}
        >
          {review.status === "approved" ? "Approved" : "Rejected"}
        </span>
      </div>
      {doctorName && <p className="mt-1 text-sm text-muted-foreground">Reviewed by Dr. {doctorName}</p>}
      <div className="mt-4 space-y-4 text-sm">
        <div>
          <p className="font-semibold text-foreground">Diagnosis</p>
          <div className="prose prose-sm mt-1 max-w-none text-muted-foreground">
            <ReactMarkdown>{review.diagnosis}</ReactMarkdown>
          </div>
        </div>
        {review.medicines && (
          <div>
            <p className="font-semibold text-foreground">Medicines</p>
            <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{review.medicines}</p>
          </div>
        )}
        {review.recommendations && (
          <div>
            <p className="font-semibold text-foreground">Recommendations</p>
            <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{review.recommendations}</p>
          </div>
        )}
        {review.diet_plan && (
          <div>
            <p className="font-semibold text-foreground">Diet Plan</p>
            <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{review.diet_plan}</p>
          </div>
        )}
        {review.follow_up_date && (
          <div>
            <p className="font-semibold text-foreground">Follow-up Date</p>
            <p className="mt-1 text-muted-foreground">
              {new Date(review.follow_up_date).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
