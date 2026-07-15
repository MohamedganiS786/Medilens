import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Check, Download, Loader2, X } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { AnalysisView, ReviewView } from "@/components/AnalysisView";
import { CardSkeleton, StatusBadge } from "@/components/ui-bits";
import { getReportDetail } from "@/lib/patient.functions";
import { submitReview } from "@/lib/doctor.functions";
import type { AiAnalysisDto, DoctorReviewDto, ReportStatus } from "@/lib/medilens-types";

export const Route = createFileRoute("/_authenticated/doctor/reports/$reportId")({
  component: DoctorReportReview,
});

function DoctorReportReview() {
  const { reportId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const fetchDetail = useServerFn(getReportDetail);
  const sendReview = useServerFn(submitReview);

  const { data, isLoading, error } = useQuery({
    queryKey: ["report-detail", reportId],
    queryFn: () => fetchDetail({ data: { reportId } }),
  });

  const [form, setForm] = useState({
    diagnosis: "",
    medicines: "",
    recommendations: "",
    dietPlan: "",
    followUpDate: "",
  });

  const reviewMutation = useMutation({
    mutationFn: (decision: "approved" | "rejected") =>
      sendReview({
        data: {
          reportId,
          diagnosis: form.diagnosis,
          medicines: form.medicines || undefined,
          recommendations: form.recommendations || undefined,
          dietPlan: form.dietPlan || undefined,
          followUpDate: form.followUpDate || undefined,
          decision,
        },
      }),
    onSuccess: (_d, decision) => {
      toast.success(decision === "approved" ? "Review submitted" : "Report rejected");
      queryClient.invalidateQueries({ queryKey: ["report-detail", reportId] });
      queryClient.invalidateQueries({ queryKey: ["doctor-reports"] });
      queryClient.invalidateQueries({ queryKey: ["doctor-dashboard"] });
      navigate({ to: "/doctor/reports" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const alreadyReviewed = Boolean(data?.review);

  return (
    <DashboardLayout role="doctor" title="Review Report">
      <div className="mx-auto max-w-4xl">
        <Link
          to="/doctor/reports"
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to queue
        </Link>

        {isLoading ? (
          <div className="space-y-5">
            <CardSkeleton className="h-32" />
            <CardSkeleton className="h-64" />
          </div>
        ) : error || !data ? (
          <div className="glass-card rounded-2xl p-8 text-center">
            <p className="text-sm text-muted-foreground">
              {error instanceof Error ? error.message : "Report not found."}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header */}
            <div className="glass-card rounded-2xl p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-foreground">{data.report.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Patient: {data.report.patient_name} · Uploaded{" "}
                    {new Date(data.report.created_at).toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={data.report.status as ReportStatus} />
                  {data.fileUrl && (
                    <a
                      href={data.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-border px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted"
                    >
                      <Download className="h-4 w-4" /> Original
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Existing review */}
            {data.review && <ReviewView review={data.review as DoctorReviewDto} />}

            {/* AI analysis */}
            {data.analysis ? (
              <AnalysisView analysis={data.analysis as unknown as AiAnalysisDto} />
            ) : (
              <div className="glass-card rounded-2xl p-6 text-center text-sm text-muted-foreground">
                AI analysis is not available for this report yet.
              </div>
            )}

            {/* Review form */}
            {!alreadyReviewed && (
              <section className="glass-card rounded-2xl border-primary/30 p-6">
                <h3 className="text-lg font-bold text-foreground">Submit Your Review</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Your diagnosis and recommendations will be shared with the patient.
                </p>
                <div className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-foreground">
                      Diagnosis <span className="text-destructive">*</span>
                    </label>
                    <textarea
                      className="input-base min-h-24"
                      value={form.diagnosis}
                      onChange={(e) => setForm((f) => ({ ...f, diagnosis: e.target.value }))}
                      maxLength={2000}
                      placeholder="Clinical assessment based on the report and AI analysis…"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-foreground">Medicines</label>
                      <textarea
                        className="input-base min-h-20"
                        value={form.medicines}
                        onChange={(e) => setForm((f) => ({ ...f, medicines: e.target.value }))}
                        maxLength={2000}
                        placeholder="Prescribed medications and dosage…"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-foreground">Recommendations</label>
                      <textarea
                        className="input-base min-h-20"
                        value={form.recommendations}
                        onChange={(e) => setForm((f) => ({ ...f, recommendations: e.target.value }))}
                        maxLength={2000}
                        placeholder="Follow-up tests, precautions…"
                      />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-foreground">Diet plan</label>
                      <textarea
                        className="input-base min-h-20"
                        value={form.dietPlan}
                        onChange={(e) => setForm((f) => ({ ...f, dietPlan: e.target.value }))}
                        maxLength={2000}
                        placeholder="Dietary guidance for the patient…"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-foreground">Follow-up date</label>
                      <input
                        type="date"
                        className="input-base"
                        value={form.followUpDate}
                        onChange={(e) => setForm((f) => ({ ...f, followUpDate: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      onClick={() => {
                        if (!form.diagnosis.trim()) {
                          toast.error("Diagnosis is required.");
                          return;
                        }
                        reviewMutation.mutate("approved");
                      }}
                      disabled={reviewMutation.isPending}
                      className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-all hover:opacity-90 disabled:opacity-60"
                    >
                      {reviewMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                      Approve & Submit
                    </button>
                    <button
                      onClick={() => {
                        if (!form.diagnosis.trim()) {
                          toast.error("Please state the reason in the diagnosis field.");
                          return;
                        }
                        if (confirm("Reject this report? The patient will be notified.")) {
                          reviewMutation.mutate("rejected");
                        }
                      }}
                      disabled={reviewMutation.isPending}
                      className="flex items-center gap-2 rounded-xl border border-destructive/40 px-5 py-2.5 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-60"
                    >
                      <X className="h-4 w-4" /> Reject
                    </button>
                  </div>
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
