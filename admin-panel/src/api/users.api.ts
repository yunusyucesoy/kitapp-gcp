import api from './axios';
import type { AdminUserRequest, AdminUserResponse } from '../types/user.types';

export const usersApi = {
    createAdmin: async (data: AdminUserRequest): Promise<AdminUserResponse> => {
        const response = await api.post<AdminUserResponse>('/admin/users', data);
        return response.data;
    },
};
