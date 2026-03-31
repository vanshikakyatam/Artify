import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { RouteGuardFallback } from "@/components/routes/RouteGuardFallback";

export function RequireAuth() {
  const location = useLocation();
  const { user, profile, loading } = useAuth();

  if (loading) {
    return <RouteGuardFallback />;
  }

  if (!user || !profile) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (profile.is_blocked) {
    return <Navigate to="/home" replace />;
  }

  return <Outlet />;
}
