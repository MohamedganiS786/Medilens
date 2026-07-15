import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/DashboardLayout";
import { ProfilePage } from "@/components/pages/ProfilePage";

export const Route = createFileRoute("/_authenticated/admin/profile")({
  component: () => (
    <DashboardLayout role="admin" title="Profile">
      <ProfilePage />
    </DashboardLayout>
  ),
});
