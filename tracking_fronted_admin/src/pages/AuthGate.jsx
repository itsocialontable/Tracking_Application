import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { checkAdminExists } from "../api/admin.js";
import { useAuth } from "../context/AuthContext.jsx";
import { FullScreenLoader } from "../components/ProtectedRoute.jsx";

export default function AuthGate() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [exists, setExists] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (isAuthenticated) return;
    checkAdminExists()
      .then(setExists)
      .catch(() => setExists(true)) // fail safe: send to login rather than register
      .finally(() => setChecking(false));
  }, [isAuthenticated]);

  if (authLoading) return <FullScreenLoader />;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;
  if (checking) return <FullScreenLoader />;

  return <Navigate to={exists ? "/login" : "/register"} replace />;
}
