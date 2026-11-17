import api from './axios';
import type { PageResponse } from '../types/common.types';
import type { DiscountCodeResponse, DiscountCodeRequest, DiscountCodeUsageResponse } from '../types/discountCode.types';

export const discountCodesApi = {
    getAll: async (page: number = 0, size: number = 20): Promise<PageResponse<DiscountCodeResponse>> => {
        const response = await api.get<PageResponse<DiscountCodeResponse>>('/admin/discount-codes', {
            params: { page, size }
        });
        return response.data;
    },

    getById: async (id: number): Promise<DiscountCodeResponse> => {
        const response = await api.get<DiscountCodeResponse>(`/admin/discount-codes/${id}`);
        return response.data;
    },

    create: async (data: DiscountCodeRequest): Promise<DiscountCodeResponse> => {
        const response = await api.post<DiscountCodeResponse>('/admin/discount-codes', data);
        return response.data;
    },

    update: async (id: number, data: DiscountCodeRequest): Promise<DiscountCodeResponse> => {
        const response = await api.put<DiscountCodeResponse>(`/admin/discount-codes/${id}`, data);
        return response.data;
    },

    delete: async (id: number): Promise<void> => {
        await api.delete(`/admin/discount-codes/${id}`);
    },

    getUsages: async (id: number, page: number = 0, size: number = 20): Promise<PageResponse<DiscountCodeUsageResponse>> => {
        const response = await api.get<PageResponse<DiscountCodeUsageResponse>>(
            `/admin/discount-codes/${id}/usages`,
            { params: { page, size } }
        );
        return response.data;
    },
};
