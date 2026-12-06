import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { ROLE_HOME } from "../utils/constants";

// <ProtectedRoute roles={[ROLES.DONOR]} /> wraps a group of routes.
export default function ProtectedRoute({ roles }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && !roles.includes(Number(user.role_id))) {
    return <Navigate to={ROLE_HOME[Number(user.role_id)] || "/login"} replace />;
  }

  return <Outlet />;
}
