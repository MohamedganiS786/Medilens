import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { FileText, Search } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { EmptyState, Pagination, StatusBadge, TableSkeleton } from "@/components/ui-bits";
import { listDoctorReports } from "@/lib/doctor.functions";
import type { ReportStatus } from "@/lib/medilens-types";

export const Route = createFileRoute("/_authenticated/doctor/reports/")({
  component: DoctorReports,
});

const PAGE_SIZE = 10;
type Filter = "pending" | "completed" | "all";

function DoctorReports() {
  const [filter, setFilter] = useState<Filter>("pending");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const fetchReports = useServerFn(listDoctorReports);
  const { data, isLoading } = useQuery({
    queryKey: ["doctor-reports", filter, search, page],
    queryFn: () => fetchReports({ data: { filter, search: search || undefined, page, pageSize: PAGE_SIZE } }),
  });

  return (
    <DashboardLayout role="doctor" title="Review Reports">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex rounded-xl border border-border p-1">
          {(["pending", "completed", "all"] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => {
                setFilter(f);
                setPage(1);
              }}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition-colors ${
                filter === f ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            className="input-base pl-9"
            placeholder="Search by report title…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : (data?.reports ?? []).length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No reports here"
          description={filter === "pending" ? "No reports are waiting for your review." : "No reports match your filters."}
        />
      ) : (
        <div className="space-y-3">
          {(data?.reports ?? []).map((r) => (
            <Link
              key={r.id}
              to="/doctor/reports/$reportId"
              params={{ reportId: r.id }}
              className="glass-card flex flex-col gap-3 rounded-2xl p-4 transition-all hover:border-primary/40 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <FileText className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{r.title}</p>
                  <p className="text-xs text-muted-foreground">
                    Patient: {r.patient_name} ·{" "}
                    {new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                  </p>
                </div>
              </div>
              <StatusBadge status={r.status as ReportStatus} />
            </Link>
          ))}
          <Pagination page={page} total={data?.total ?? 0} pageSize={PAGE_SIZE} onChange={setPage} />
        </div>
      )}
    </DashboardLayout>
  );
}
