import { useAuthStore } from '../store/authStore';
import { Role } from '../types/enums';

export const useAuth = () => {
    const user = useAuthStore((state) => state.user);
    const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

    const role = user?.role ?? null;
    const isSuperAdmin = role === Role.SUPER_ADMIN;
    const isAdmin = role === Role.ADMIN;
    const isPanelUser = isSuperAdmin || isAdmin;

    return {
        user,
        isAuthenticated,
        role,
        isAdmin,
        isSuperAdmin,
        isPanelUser,
    };
};
