import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/DashboardLayout";
import { NotificationsPage } from "@/components/pages/NotificationsPage";

export const Route = createFileRoute("/_authenticated/doctor/notifications")({
  component: () => (
    <DashboardLayout role="doctor" title="Notifications">
      <NotificationsPage />
    </DashboardLayout>
  ),
});
