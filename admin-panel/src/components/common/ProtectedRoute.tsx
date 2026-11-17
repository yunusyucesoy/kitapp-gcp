import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { Role } from '../../types/enums';

interface ProtectedRouteProps {
    requireSuperAdmin?: boolean;
    children?: React.ReactNode;
}

const PANEL_ALLOWED_ROLES: Role[] = [Role.ADMIN, Role.SUPER_ADMIN];

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ requireSuperAdmin = false, children }) => {
    const { isAuthenticated, user } = useAuthStore();

    if (!isAuthenticated || !user) {
        return <Navigate to="/login" replace />;
    }

    if (!PANEL_ALLOWED_ROLES.includes(user.role)) {
        return <Navigate to="/login" replace />;
    }

    if (requireSuperAdmin && user.role !== Role.SUPER_ADMIN) {
        return <Navigate to="/" replace />;
    }

    return <>{children ?? <Outlet />}</>;
};

export default ProtectedRoute;
