import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Users } from "lucide-react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { EmptyState, TableSkeleton } from "@/components/ui-bits";
import { listDoctorPatients } from "@/lib/doctor.functions";

export const Route = createFileRoute("/_authenticated/doctor/patients")({
  component: DoctorPatients,
});

function DoctorPatients() {
  const fetchPatients = useServerFn(listDoctorPatients);
  const { data, isLoading } = useQuery({
    queryKey: ["doctor-patients"],
    queryFn: () => fetchPatients(),
  });

  return (
    <DashboardLayout role="doctor" title="My Patients">
      {isLoading ? (
        <TableSkeleton rows={6} />
      ) : (data?.patients ?? []).length === 0 ? (
        <EmptyState
          icon={Users}
          title="No patients yet"
          description="Patients whose reports are assigned to you will appear here."
        />
      ) : (
        <div className="glass-card overflow-x-auto rounded-2xl">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-5 py-3.5">Patient</th>
                <th className="px-5 py-3.5">Contact</th>
                <th className="px-5 py-3.5">Reports</th>
                <th className="px-5 py-3.5">Reviewed</th>
                <th className="px-5 py-3.5">Latest Report</th>
              </tr>
            </thead>
            <tbody>
              {(data?.patients ?? []).map((p) => (
                <tr key={p.id} className="border-b border-border/50 last:border-0">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
                        {(p.full_name || "P").charAt(0).toUpperCase()}
                      </span>
                      <div>
                        <p className="font-semibold text-foreground">{p.full_name}</p>
                        <p className="text-xs capitalize text-muted-foreground">{p.gender || "—"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-muted-foreground">
                    <p>{p.email}</p>
                    <p className="text-xs">{p.phone || "—"}</p>
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-foreground">{p.reportCount}</td>
                  <td className="px-5 py-3.5 text-muted-foreground">{p.reviewedCount}</td>
                  <td className="px-5 py-3.5 text-muted-foreground">
                    {p.latestReport
                      ? new Date(p.latestReport).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
}
