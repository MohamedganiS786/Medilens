import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/DashboardLayout";
import { NotificationsPage } from "@/components/pages/NotificationsPage";

export const Route = createFileRoute("/_authenticated/admin/notifications")({
  component: () => (
    <DashboardLayout role="admin" title="Notifications">
      <NotificationsPage />
    </DashboardLayout>
  ),
});
