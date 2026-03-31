import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { RouteGuardFallback } from "@/components/routes/RouteGuardFallback";

export function RequireArtist() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return <RouteGuardFallback />;
  }

  if (!user || !profile) {
    return <Navigate to="/login" replace />;
  }

  if (profile.is_blocked || profile.role !== "artist") {
    return <Navigate to="/home" replace />;
  }

  return <Outlet />;
}
