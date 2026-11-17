import api from './axios';
import type { LoginRequest, LoginResponse, RefreshTokenResponse, User } from '../types/auth.types';

export const authApi = {
    login: async (data: LoginRequest): Promise<LoginResponse> => {
        const response = await api.post<LoginResponse>('/users/login', data);
        return response.data;
    },

    logout: async (): Promise<{ message: string; status: string }> => {
        const response = await api.post('/users/logout');
        return response.data;
    },

    refreshToken: async (refreshToken: string): Promise<RefreshTokenResponse> => {
        const response = await api.post<RefreshTokenResponse>(
            '/users/refresh',
            {},
            {
                headers: {
                    Authorization: `Bearer ${refreshToken}`,
                },
            }
        );
        return response.data;
    },

    getProfile: async (): Promise<User> => {
        const response = await api.get<User>('/profile/me');
        return response.data;
    },

    /**
     * Backend `GET /api/users/cities` — public, cached.
     * 81 il + 'Diğer' Türkçe karakterli enum value'larını döner.
     */
    getCities: async (): Promise<string[]> => {
        const response = await api.get<string[]>('/users/cities');
        return response.data;
    },
};
