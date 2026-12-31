import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ permission, roles, children }) {
  const { user, loading, can, hasRole } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-bronze" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  if (permission && !can(permission)) return <Navigate to="/forbidden" replace />;
  if (roles && !hasRole(...roles)) return <Navigate to="/forbidden" replace />;
  return children;
}
