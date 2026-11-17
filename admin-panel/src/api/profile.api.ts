import api from './axios';
import type { ProfileResponse, UpdatePasswordRequest } from '../types/profile.types';

export const profileApi = {
    /** GET /api/profile/me — current authenticated user's full profile. */
    getMe: async (): Promise<ProfileResponse> => {
        const response = await api.get<ProfileResponse>('/profile/me');
        return response.data;
    },

    /**
     * PUT /api/profile/password — change the current user's password.
     * Backend validates: currentPassword matches, newPassword passes ValidPassword
     * (min 8, upper+lower+digit+symbol), confirmPassword matches newPassword.
     * Rate limited 5/min/user.
     */
    changePassword: async (data: UpdatePasswordRequest): Promise<{ message: string }> => {
        const response = await api.put<{ message: string }>('/profile/password', data);
        return response.data;
    },
};
