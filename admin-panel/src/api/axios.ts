import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { authApi } from './auth.api';
import { showToast } from '../components/common/Toast';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    timeout: 10000,
});

api.interceptors.request.use(
    (config) => {
        const token = useAuthStore.getState().accessToken;
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        // Prevent infinite loop: if the error comes from the refresh endpoint, logout and don't retry
        if (originalRequest.url?.includes('/users/refresh')) {
            useAuthStore.getState().logout();
            window.location.href = '/login';
            return Promise.reject(error);
        }

        if (error.response?.status === 403) {
            showToast({
                message: 'Bu işlem için yetkiniz bulunmuyor.',
                variant: 'error',
            });
            return Promise.reject(error);
        }

        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;
            try {
                const refreshToken = useAuthStore.getState().refreshToken;
                if (refreshToken) {
                    const data = await authApi.refreshToken(refreshToken);
                    useAuthStore.getState().setAccessToken(data.accessToken);

                    originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
                    return api(originalRequest);
                } else {
                    // No refresh token available
                    useAuthStore.getState().logout();
                    window.location.href = '/login';
                }
            } catch (refreshError) {
                console.error('Token refresh failed', refreshError);
                useAuthStore.getState().logout();
                window.location.href = '/login';
            }
        }
        return Promise.reject(error);
    }
);

export default api;
