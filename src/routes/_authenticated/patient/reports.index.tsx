import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { FileText, Search, Trash2, Upload } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { EmptyState, Pagination, StatusBadge, TableSkeleton } from "@/components/ui-bits";
import { deleteReport, listMyReports } from "@/lib/patient.functions";
import { REPORT_STATUS_LABELS, type ReportStatus } from "@/lib/medilens-types";

export const Route = createFileRoute("/_authenticated/patient/reports/")({
  component: MyReports,
});

const PAGE_SIZE = 10;

function MyReports() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();

  const fetchReports = useServerFn(listMyReports);
  const removeReport = useServerFn(deleteReport);

  const { data, isLoading } = useQuery({
    queryKey: ["my-reports", search, status, page],
    queryFn: () => fetchReports({ data: { search: search || undefined, status, page, pageSize: PAGE_SIZE } }),
  });

  const deleteMutation = useMutation({
    mutationFn: (reportId: string) => removeReport({ data: { reportId } }),
    onSuccess: () => {
      toast.success("Report deleted");
      queryClient.invalidateQueries({ queryKey: ["my-reports"] });
      queryClient.invalidateQueries({ queryKey: ["patient-dashboard"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <DashboardLayout role="patient" title="My Reports">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            className="input-base pl-9"
            placeholder="Search reports…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <select
          className="input-base sm:w-52"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">All statuses</option>
          {Object.entries(REPORT_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <Link
          to="/patient/upload"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
        >
          <Upload className="h-4 w-4" /> Upload
        </Link>
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : (data?.reports ?? []).length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No reports found"
          description={search || status !== "all" ? "Try adjusting your search or filters." : "Upload your first medical report to get started."}
        />
      ) : (
        <div className="space-y-3">
          {(data?.reports ?? []).map((r) => (
            <div
              key={r.id}
              className="glass-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <Link
                to="/patient/reports/$reportId"
                params={{ reportId: r.id }}
                className="flex min-w-0 flex-1 items-center gap-3"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <FileText className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{r.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}{" "}
                    · {(r.file_size / 1024 / 1024).toFixed(1)} MB
                  </p>
                </div>
              </Link>
              <div className="flex items-center gap-3">
                <StatusBadge status={r.status as ReportStatus} />
                <button
                  onClick={() => {
                    if (confirm(`Delete "${r.title}"? This cannot be undone.`)) {
                      deleteMutation.mutate(r.id);
                    }
                  }}
                  disabled={deleteMutation.isPending}
                  className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  aria-label="Delete report"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
          <Pagination page={page} total={data?.total ?? 0} pageSize={PAGE_SIZE} onChange={setPage} />
        </div>
      )}
    </DashboardLayout>
  );
}
