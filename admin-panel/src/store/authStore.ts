import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, LoginResponse } from '../types/auth.types';

interface AuthState {
    user: User | null;
    accessToken: string | null;
    refreshToken: string | null;
    isAuthenticated: boolean;
    login: (data: LoginResponse) => void;
    logout: () => void;
    setAccessToken: (token: string) => void;
    setUser: (user: User) => void;
    patchUser: (patch: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            accessToken: null,
            refreshToken: null,
            isAuthenticated: false,

            login: (data: LoginResponse) => {
                set({
                    user: {
                        id: data.userId,
                        username: data.username,
                        email: data.email,
                        role: data.role,
                        firstName: '', // These might need to be fetched separately or added to login response if available
                        lastName: '',
                    },
                    accessToken: data.accessToken,
                    refreshToken: data.refreshToken,
                    isAuthenticated: true,
                });
            },

            logout: () => {
                set({
                    user: null,
                    accessToken: null,
                    refreshToken: null,
                    isAuthenticated: false,
                });
                localStorage.removeItem('auth_token'); // Clear legacy keys if any
                localStorage.removeItem('refresh_token');
            },

            setAccessToken: (token: string) => {
                set({ accessToken: token });
            },

            setUser: (user: User) => {
                set({ user });
            },

            patchUser: (patch: Partial<User>) => {
                set((state) =>
                    state.user ? { user: { ...state.user, ...patch } } : {},
                );
            },
        }),
        {
            name: 'auth-storage',
            partialize: (state) => ({
                user: state.user,
                accessToken: state.accessToken,
                refreshToken: state.refreshToken,
                isAuthenticated: state.isAuthenticated,
            }),
        }
    )
);

export const getAuthToken = () => useAuthStore.getState().accessToken;
