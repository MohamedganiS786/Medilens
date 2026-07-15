import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/DashboardLayout";
import { SettingsPage } from "@/components/pages/SettingsPage";

export const Route = createFileRoute("/_authenticated/doctor/settings")({
  component: () => (
    <DashboardLayout role="doctor" title="Settings">
      <SettingsPage />
    </DashboardLayout>
  ),
});
