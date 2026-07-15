import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, Download, Loader2, RefreshCcw, Stethoscope } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { AnalysisView, ReviewView } from "@/components/AnalysisView";
import { CardSkeleton, StatusBadge } from "@/components/ui-bits";
import { getReportDetail } from "@/lib/patient.functions";
import { analyzeReport } from "@/lib/ai.functions";
import type { AiAnalysisDto, DoctorReviewDto, ReportStatus } from "@/lib/medilens-types";

export const Route = createFileRoute("/_authenticated/patient/reports/$reportId")({
  component: ReportDetail,
});

function ReportDetail() {
  const { reportId } = Route.useParams();
  const queryClient = useQueryClient();
  const fetchDetail = useServerFn(getReportDetail);
  const doAnalyze = useServerFn(analyzeReport);

  const { data, isLoading, error } = useQuery({
    queryKey: ["report-detail", reportId],
    queryFn: () => fetchDetail({ data: { reportId } }),
  });

  const retryMutation = useMutation({
    mutationFn: () => doAnalyze({ data: { reportId } }),
    onSuccess: () => {
      toast.success("AI analysis complete");
      queryClient.invalidateQueries({ queryKey: ["report-detail", reportId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <DashboardLayout role="patient" title="Report Details">
      <div className="mx-auto max-w-4xl">
        <Link
          to="/patient/reports"
          className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to reports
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
                    Uploaded{" "}
                    {new Date(data.report.created_at).toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                    {data.report.doctor_name && (
                      <>
                        {" "}
                        · Assigned to Dr. {data.report.doctor_name}
                        {data.doctorSpecialization ? ` (${data.doctorSpecialization})` : ""}
                      </>
                    )}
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

            {/* Doctor review first when available */}
            {data.review && (
              <ReviewView review={data.review as DoctorReviewDto} doctorName={data.report.doctor_name} />
            )}

            {/* AI analysis */}
            {data.analysis ? (
              <AnalysisView analysis={data.analysis as unknown as AiAnalysisDto} />
            ) : (
              <div className="glass-card rounded-2xl p-8 text-center">
                <Stethoscope className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-3 text-sm font-semibold text-foreground">AI analysis not available yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Run the AI analysis to extract values, detect conditions and get suggestions.
                </p>
                <button
                  onClick={() => retryMutation.mutate()}
                  disabled={retryMutation.isPending}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
                >
                  {retryMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Analyzing…
                    </>
                  ) : (
                    <>
                      <RefreshCcw className="h-4 w-4" /> Run AI Analysis
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
