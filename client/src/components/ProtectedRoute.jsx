import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

export default function ProtectedRoute({
  children,
  admin = false,
  requiredRole = null,
  loginPath = null,
}) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const targetRole = requiredRole || (admin ? "store_admin" : null);

  if (loading) {
    return <div className="auth-loading">Checking authentication...</div>;
  }

  if (!user) {
    const fallbackLogin =
      loginPath ||
      (targetRole === "emi_admin"
        ? "/emi-admin/login"
        : targetRole === "store_admin"
          ? "/admin/login"
          : "/login");
    return <Navigate to={fallbackLogin} state={{ from: location }} replace />;
  }

  if (targetRole && user.role !== targetRole) {
    const redirectByRole =
      user.role === "store_admin" || user.role === "admin"
        ? "/admin"
        : user.role === "emi_admin"
          ? "/emi-admin"
          : "/";
    return <Navigate to={redirectByRole} replace />;
  }

  return children;
}
