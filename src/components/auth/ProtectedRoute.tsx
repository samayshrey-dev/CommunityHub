import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useHub } from '../../context/HubContext';
import { UserRole } from '../../types';

interface ProtectedRouteProps {
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  children,
}) => {
  const { user, authLoading } = useHub();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FFFFFF]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#7047EB] border-t-transparent" />
          <p className="font-mono-tech text-xs tracking-widest text-[#777180] uppercase">
            Verifying Session
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const redirectPath =
      user.role === 'admin'
        ? '/dashboard/admin'
        : user.role === 'provider'
        ? '/dashboard/provider'
        : '/dashboard/resident';
    return <Navigate to={redirectPath} replace />;
  }

  return <>{children}</>;
};
