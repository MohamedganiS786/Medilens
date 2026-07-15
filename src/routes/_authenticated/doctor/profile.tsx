import { createFileRoute } from "@tanstack/react-router";
import { DashboardLayout } from "@/components/DashboardLayout";
import { ProfilePage } from "@/components/pages/ProfilePage";

export const Route = createFileRoute("/_authenticated/doctor/profile")({
  component: () => (
    <DashboardLayout role="doctor" title="Profile">
      <ProfilePage isDoctor />
    </DashboardLayout>
  ),
});
