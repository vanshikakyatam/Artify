import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { RouteGuardFallback } from "@/components/routes/RouteGuardFallback";

const ADMIN_EMAIL = "artify.admin@gmail.com";

export function RequireAdmin() {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return <RouteGuardFallback />;
  }

  const isAdmin =
    user?.email?.trim().toLowerCase() === ADMIN_EMAIL || profile?.role === "admin";

  if (!user || !profile || !isAdmin || profile.is_blocked) {
    return <Navigate to="/home" replace />;
  }

  return <Outlet />;
}
