import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/DashboardLayout";
import { SettingsPage } from "@/components/pages/SettingsPage";

export const Route = createFileRoute("/_authenticated/admin/settings")({
  component: () => (
    <DashboardLayout role="admin" title="Settings">
      <SettingsPage />
    </DashboardLayout>
  ),
});
