import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { discountCodesApi } from '../api/discountCodes.api';
import type { DiscountCodeRequest } from '../types/discountCode.types';

export const useDiscountCodes = (page: number = 0, size: number = 20) => {
    return useQuery({
        queryKey: ['discountCodes', page, size],
        queryFn: () => discountCodesApi.getAll(page, size),
    });
};

export const useDiscountCode = (id: number) => {
    return useQuery({
        queryKey: ['discountCodes', id],
        queryFn: () => discountCodesApi.getById(id),
        enabled: !!id,
    });
};

export const useDiscountCodeUsages = (id: number, page: number = 0, size: number = 20) => {
    return useQuery({
        queryKey: ['discountCodeUsages', id, page, size],
        queryFn: () => discountCodesApi.getUsages(id, page, size),
        enabled: !!id,
    });
};

export const useCreateDiscountCode = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: DiscountCodeRequest) => discountCodesApi.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['discountCodes'] });
        },
    });
};

export const useUpdateDiscountCode = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: DiscountCodeRequest }) =>
            discountCodesApi.update(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['discountCodes'] });
        },
    });
};

export const useDeleteDiscountCode = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => discountCodesApi.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['discountCodes'] });
        },
    });
};
