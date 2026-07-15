import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { FileText, Search, UserPlus } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { EmptyState, Pagination, StatusBadge, TableSkeleton } from "@/components/ui-bits";
import { assignDoctor, listAllReports, listDoctors } from "@/lib/admin.functions";
import { REPORT_STATUS_LABELS, type ReportStatus } from "@/lib/medilens-types";

export const Route = createFileRoute("/_authenticated/admin/reports")({
  component: AdminReports,
});

const PAGE_SIZE = 10;

function AdminReports() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [assigning, setAssigning] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const fetchReports = useServerFn(listAllReports);
  const fetchDoctors = useServerFn(listDoctors);
  const doAssign = useServerFn(assignDoctor);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-reports", search, status, page],
    queryFn: () => fetchReports({ data: { search: search || undefined, status, page, pageSize: PAGE_SIZE } }),
  });
  const { data: doctorsData } = useQuery({
    queryKey: ["admin-doctors"],
    queryFn: () => fetchDoctors(),
  });

  const assignMutation = useMutation({
    mutationFn: ({ reportId, doctorId }: { reportId: string; doctorId: string }) =>
      doAssign({ data: { reportId, doctorId } }),
    onSuccess: () => {
      toast.success("Doctor assigned");
      setAssigning(null);
      queryClient.invalidateQueries({ queryKey: ["admin-reports"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const doctors = doctorsData?.doctors ?? [];

  return (
    <DashboardLayout role="admin" title="All Reports">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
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
      </div>

      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : (data?.reports ?? []).length === 0 ? (
        <EmptyState icon={FileText} title="No reports found" description="Try adjusting your search or filters." />
      ) : (
        <>
          <div className="glass-card overflow-x-auto rounded-2xl">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-3.5">Report</th>
                  <th className="px-5 py-3.5">Patient</th>
                  <th className="px-5 py-3.5">Doctor</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Uploaded</th>
                  <th className="px-5 py-3.5 text-right">Assign</th>
                </tr>
              </thead>
              <tbody>
                {(data?.reports ?? []).map((r) => (
                  <tr key={r.id} className="border-b border-border/50 last:border-0">
                    <td className="max-w-56 truncate px-5 py-3.5 font-semibold text-foreground">{r.title}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">{r.patient_name}</td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {assigning === r.id ? (
                        <select
                          className="input-base w-44 py-1.5 text-xs"
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) {
                              assignMutation.mutate({ reportId: r.id, doctorId: e.target.value });
                            }
                          }}
                        >
                          <option value="" disabled>
                            Select doctor…
                          </option>
                          {doctors.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.full_name}
                              {d.specialization ? ` — ${d.specialization}` : ""}
                            </option>
                          ))}
                        </select>
                      ) : (
                        r.doctor_name || <span className="text-xs italic">Unassigned</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={r.status as ReportStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-muted-foreground">
                      {new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => setAssigning(assigning === r.id ? null : r.id)}
                        className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                        aria-label="Assign doctor"
                        title="Assign / reassign doctor"
                      >
                        <UserPlus className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} total={data?.total ?? 0} pageSize={PAGE_SIZE} onChange={setPage} />
        </>
      )}
    </DashboardLayout>
  );
}
