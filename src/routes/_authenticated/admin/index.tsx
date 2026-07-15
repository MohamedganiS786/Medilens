import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "framer-motion";
import { Clock, FileText, ShieldCheck, Stethoscope, Users } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardLayout } from "@/components/DashboardLayout";
import { CardSkeleton, StatCard } from "@/components/ui-bits";
import { getAdminDashboard } from "@/lib/admin.functions";
import { REPORT_STATUS_LABELS, type ReportStatus } from "@/lib/medilens-types";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: AdminDashboard,
});

function AdminDashboard() {
  const fetchDashboard = useServerFn(getAdminDashboard);
  const { data, isLoading } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () => fetchDashboard(),
  });

  return (
    <DashboardLayout role="admin" title="Admin Dashboard">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-6">
        <h2 className="font-display text-2xl font-bold text-foreground">Platform Overview</h2>
        <p className="mt-1 text-sm text-muted-foreground">Monitor users, reports and review activity.</p>
      </motion.div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[0, 1, 2, 3, 4].map((i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <StatCard label="Patients" value={data?.stats.totalPatients ?? 0} icon={Users} index={0} />
            <StatCard label="Doctors" value={data?.stats.totalDoctors ?? 0} icon={Stethoscope} tone="accent" index={1} />
            <StatCard label="Reports Uploaded" value={data?.stats.reportsUploaded ?? 0} icon={FileText} tone="secondary" index={2} />
            <StatCard label="Reviewed" value={data?.stats.reportsReviewed ?? 0} icon={ShieldCheck} tone="success" index={3} />
            <StatCard label="Pending" value={data?.stats.pendingReports ?? 0} icon={Clock} tone="warning" index={4} />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="glass-card rounded-2xl p-6 lg:col-span-3"
            >
              <h3 className="text-base font-bold text-foreground">Uploads — Last 14 Days</h3>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data?.series ?? []}>
                    <defs>
                      <linearGradient id="uploadsFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0f766e" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#0f766e" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
                    <Tooltip />
                    <Area type="monotone" dataKey="uploads" stroke="#0f766e" strokeWidth={2} fill="url(#uploadsFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.section>

            <motion.section
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-card rounded-2xl p-6 lg:col-span-2"
            >
              <h3 className="text-base font-bold text-foreground">Reports by Status</h3>
              <div className="mt-4 space-y-3">
                {(Object.keys(REPORT_STATUS_LABELS) as ReportStatus[]).map((s) => {
                  const count = data?.statusCounts?.[s] ?? 0;
                  const total = data?.stats.reportsUploaded || 1;
                  return (
                    <div key={s}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">{REPORT_STATUS_LABELS[s]}</span>
                        <span className="font-semibold text-foreground">{count}</span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full gradient-hero transition-all"
                          style={{ width: `${Math.round((count / total) * 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.section>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
