import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/DashboardLayout";
import { SettingsPage } from "@/components/pages/SettingsPage";

export const Route = createFileRoute("/_authenticated/patient/settings")({
  component: () => (
    <DashboardLayout role="patient" title="Settings">
      <SettingsPage />
    </DashboardLayout>
  ),
});
