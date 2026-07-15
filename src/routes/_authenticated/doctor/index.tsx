import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "framer-motion";
import { ClipboardCheck, Clock, FileText, Users } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DashboardLayout, useMe } from "@/components/DashboardLayout";
import { CardSkeleton, EmptyState, StatCard, StatusBadge } from "@/components/ui-bits";
import { getDoctorDashboard } from "@/lib/doctor.functions";
import type { ReportStatus } from "@/lib/medilens-types";

export const Route = createFileRoute("/_authenticated/doctor/")({
  component: DoctorDashboard,
});

function DoctorDashboard() {
  const { data: me } = useMe();
  const fetchDashboard = useServerFn(getDoctorDashboard);
  const { data, isLoading } = useQuery({
    queryKey: ["doctor-dashboard"],
    queryFn: () => fetchDashboard(),
  });

  return (
    <DashboardLayout role="doctor" title="Doctor Dashboard">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-6">
        <h2 className="font-display text-2xl font-bold text-foreground">
          Welcome, Dr. {me?.profile?.full_name?.split(" ")[0] || ""} 🩺
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {data?.stats.pending
            ? `You have ${data.stats.pending} report${data.stats.pending === 1 ? "" : "s"} waiting for review.`
            : "No pending reviews — great job staying on top of things."}
        </p>
      </motion.div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Pending Reviews" value={data?.stats.pending ?? 0} icon={Clock} tone="warning" index={0} />
            <StatCard label="Reviews Today" value={data?.stats.todayReviews ?? 0} icon={ClipboardCheck} tone="accent" index={1} />
            <StatCard label="Total Completed" value={data?.stats.completed ?? 0} icon={FileText} tone="success" index={2} />
            <StatCard label="My Patients" value={data?.stats.totalPatients ?? 0} icon={Users} index={3} />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            {/* Pending queue */}
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="glass-card rounded-2xl p-6 lg:col-span-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-foreground">Pending Reviews</h3>
                <Link to="/doctor/reports" className="text-sm font-semibold text-primary hover:underline">
                  View all
                </Link>
              </div>
              {(data?.pendingReports ?? []).length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    icon={ClipboardCheck}
                    title="Queue is clear"
                    description="New AI-analyzed reports assigned to you will appear here."
                  />
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {(data?.pendingReports ?? []).map((r) => (
                    <Link
                      key={r.id}
                      to="/doctor/reports/$reportId"
                      params={{ reportId: r.id }}
                      className="flex items-center justify-between rounded-xl border border-border bg-card/60 p-4 transition-all hover:border-primary/40 hover:shadow-glow"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning/15 text-warning-foreground dark:text-warning">
                          <FileText className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-foreground">{r.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(r.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={r.status as ReportStatus} />
                    </Link>
                  ))}
                </div>
              )}
            </motion.section>

            {/* Weekly chart */}
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-card rounded-2xl p-6 lg:col-span-2"
            >
              <h3 className="text-base font-bold text-foreground">Reviews This Week</h3>
              <div className="mt-4 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.chart ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="var(--muted-foreground)" />
                    <Tooltip />
                    <Bar dataKey="reviews" fill="#0f766e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </motion.section>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
