import { useQuery } from '@tanstack/react-query';
import { purchaseAdminApi, type PurchaseSearchFilters } from '../api/purchaseAdmin.api';

export const useAdminPurchases = (filters: PurchaseSearchFilters) => {
    return useQuery({
        queryKey: ['adminPurchases', filters],
        queryFn: () => purchaseAdminApi.searchPurchases(filters),
    });
};

export const useAdminPurchaseDetail = (id: number | null | undefined) => {
    return useQuery({
        queryKey: ['adminPurchaseDetail', id],
        queryFn: () => purchaseAdminApi.getPurchaseDetail(id as number),
        enabled: !!id,
    });
};

