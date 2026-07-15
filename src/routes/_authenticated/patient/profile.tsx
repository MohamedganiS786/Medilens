import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/DashboardLayout";
import { ProfilePage } from "@/components/pages/ProfilePage";

export const Route = createFileRoute("/_authenticated/patient/profile")({
  component: () => (
    <DashboardLayout role="patient" title="Profile">
      <ProfilePage />
    </DashboardLayout>
  ),
});
