import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "framer-motion";
import { FileText, Upload, Clock, Stethoscope, Sparkles } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { DashboardLayout, useMe } from "@/components/DashboardLayout";
import { CardSkeleton, StatCard, StatusBadge, EmptyState } from "@/components/ui-bits";
import { getPatientDashboard } from "@/lib/patient.functions";
import { REPORT_STATUS_LABELS, type ReportStatus } from "@/lib/medilens-types";

export const Route = createFileRoute("/_authenticated/patient/")({
  component: PatientDashboard,
});

const PIE_COLORS = ["#94a3b8", "#0891b2", "#f59e0b", "#10b981", "#ef4444"];
const PIE_ORDER: ReportStatus[] = ["uploaded", "processing", "ai_completed", "doctor_reviewed", "rejected"];

function PatientDashboard() {
  const { data: me } = useMe();
  const fetchDashboard = useServerFn(getPatientDashboard);
  const { data, isLoading } = useQuery({
    queryKey: ["patient-dashboard"],
    queryFn: () => fetchDashboard(),
  });

  const pieData = PIE_ORDER.map((s, i) => ({
    name: REPORT_STATUS_LABELS[s],
    value: data?.statusCounts?.[s] ?? 0,
    fill: PIE_COLORS[i],
  })).filter((d) => d.value > 0);

  return (
    <DashboardLayout role="patient" title="Patient Dashboard">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-6">
        <h2 className="font-display text-2xl font-bold text-foreground">
          Welcome back, {me?.profile?.full_name?.split(" ")[0] || "there"} 👋
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Upload a medical report and get instant AI-powered insights.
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
            <StatCard label="Total Reports" value={data?.stats.total ?? 0} icon={FileText} index={0} />
            <StatCard label="Pending Review" value={data?.stats.pendingReview ?? 0} icon={Clock} tone="warning" index={1} />
            <StatCard label="AI Analyzed" value={data?.stats.aiCompleted ?? 0} icon={Sparkles} tone="accent" index={2} />
            <StatCard label="Doctor Reviewed" value={data?.stats.doctorReviewed ?? 0} icon={Stethoscope} tone="success" index={3} />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            {/* Recent reports */}
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="glass-card rounded-2xl p-6 lg:col-span-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-foreground">Recent Reports</h3>
                <Link to="/patient/reports" className="text-sm font-semibold text-primary hover:underline">
                  View all
                </Link>
              </div>
              {(data?.recent ?? []).length === 0 ? (
                <div className="mt-4">
                  <EmptyState
                    icon={FileText}
                    title="No reports yet"
                    description="Upload your first medical report to get an AI analysis in seconds."
                    action={
                      <Link
                        to="/patient/upload"
                        className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
                      >
                        <Upload className="h-4 w-4" /> Upload Report
                      </Link>
                    }
                  />
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {(data?.recent ?? []).map((r) => (
                    <Link
                      key={r.id}
                      to="/patient/reports/$reportId"
                      params={{ reportId: r.id }}
                      className="flex items-center justify-between rounded-xl border border-border bg-card/60 p-4 transition-all hover:border-primary/40 hover:shadow-glow"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <FileText className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-foreground">{r.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(r.created_at).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={r.status as ReportStatus} />
                    </Link>
                  ))}
                </div>
              )}
            </motion.section>

            {/* Status chart */}
            <motion.section
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-card rounded-2xl p-6 lg:col-span-2"
            >
              <h3 className="text-base font-bold text-foreground">Report Status</h3>
              {pieData.length === 0 ? (
                <p className="mt-8 text-center text-sm text-muted-foreground">No data yet</p>
              ) : (
                <>
                  <div className="mt-2 h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={4}>
                          {pieData.map((entry, i) => (
                            <Cell key={i} fill={entry.fill} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {pieData.map((d) => (
                      <div key={d.name} className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 text-muted-foreground">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.fill }} />
                          {d.name}
                        </span>
                        <span className="font-semibold text-foreground">{d.value}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </motion.section>
          </div>
        </>
      )}
    </DashboardLayout>
  );
}
