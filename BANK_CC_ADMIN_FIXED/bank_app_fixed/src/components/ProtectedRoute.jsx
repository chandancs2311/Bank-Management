// src/components/ProtectedRoute.jsx
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Spinner() {
  return (
    <div className="app-loader">
      <div className="loader-logo">CC</div>
      <div className="loader-spinner" />
      <p>Verifying access…</p>
    </div>
  );
}

// Base guard — must be signed in
export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user)   return <Navigate to="/login" replace />;
  return children ? children : <Outlet />;
}

// Admin-only
export function AdminRoute({ children }) {
  const { userData, loading } = useAuth();
  if (loading) return <Spinner />;
  if (userData?.role !== "admin") {
    if (userData?.role === "employee") return <Navigate to="/employee" replace />;
    return <Navigate to="/user" replace />;
  }
  return children ? children : <Outlet />;
}

// Employee-only
export function EmployeeRoute({ children }) {
  const { userData, loading } = useAuth();
  if (loading) return <Spinner />;
  if (userData?.role === "admin")    return <Navigate to="/admin"    replace />;
  if (userData?.role !== "employee") return <Navigate to="/user"     replace />;
  return children ? children : <Outlet />;
}

// Customer-only
export function UserRoute({ children }) {
  const { userData, loading } = useAuth();
  if (loading) return <Spinner />;
  if (userData?.role === "admin")    return <Navigate to="/admin"    replace />;
  if (userData?.role === "employee") return <Navigate to="/employee" replace />;
  return children ? children : <Outlet />;
}

export default ProtectedRoute;