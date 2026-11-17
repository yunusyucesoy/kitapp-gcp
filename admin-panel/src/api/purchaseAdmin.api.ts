import api from './axios';
import type { PageResponse } from '../types/common.types';
import type { PurchaseResponse } from '../types/purchase.types';

export interface PurchaseSearchFilters {
    username?: string;
    bookTitle?: string;
    status?: string;
    transactionId?: string;
    startDate?: string;
    endDate?: string;
    minPrice?: number;
    maxPrice?: number;
    page?: number;
    size?: number;
}

export const purchaseAdminApi = {
    searchPurchases: async (filters: PurchaseSearchFilters = {}): Promise<PageResponse<PurchaseResponse>> => {
        const {
            username,
            bookTitle,
            status,
            transactionId,
            startDate,
            endDate,
            minPrice,
            maxPrice,
            page = 0,
            size = 20,
        } = filters;

        const response = await api.get<PageResponse<PurchaseResponse>>('/admin/purchases', {
            params: {
                username: username?.trim() || undefined,
                bookTitle: bookTitle?.trim() || undefined,
                status,
                transactionId: transactionId?.trim() || undefined,
                startDate,
                endDate,
                minPrice,
                maxPrice,
                page,
                size,
            },
        });

        return response.data;
    },

    getPurchaseDetail: async (id: number): Promise<PurchaseResponse> => {
        const response = await api.get<PurchaseResponse>(`/admin/purchases/${id}`);
        return response.data;
    },
};

