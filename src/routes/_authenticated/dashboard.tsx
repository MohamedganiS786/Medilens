import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { getMyContext } from "@/lib/auth.functions";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: DashboardRedirect,
});

function DashboardRedirect() {
  const fetchMe = useServerFn(getMyContext);
  const { data, isError } = useQuery({ queryKey: ["me"], queryFn: () => fetchMe() });

  if (isError) return <Navigate to="/auth" replace />;
  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (data.role === "admin") return <Navigate to="/admin" replace />;
  if (data.role === "doctor") return <Navigate to="/doctor" replace />;
  return <Navigate to="/patient" replace />;
}
