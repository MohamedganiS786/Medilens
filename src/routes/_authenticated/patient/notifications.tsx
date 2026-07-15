import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/DashboardLayout";
import { NotificationsPage } from "@/components/pages/NotificationsPage";

export const Route = createFileRoute("/_authenticated/patient/notifications")({
  component: () => (
    <DashboardLayout role="patient" title="Notifications">
      <NotificationsPage />
    </DashboardLayout>
  ),
});
