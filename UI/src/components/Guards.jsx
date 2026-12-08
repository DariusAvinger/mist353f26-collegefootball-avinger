import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export function RequireAuth({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
  return children;
}

// Hides admin pages from regular users. The API itself does not check roles.
export function RequireAdmin({ children }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) return <Navigate to="/" replace />;
  return children;
}
