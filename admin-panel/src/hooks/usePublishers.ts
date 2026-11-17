import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { publishersApi } from '../api/publishers.api';
import type { CreatePublisherRequest, UpdatePublisherRequest } from '../types/publisher.types';

export const usePublishers = () => {
    return useQuery({
        queryKey: ['publishers'],
        queryFn: publishersApi.getAll,
    });
};

export const usePublisher = (id: number) => {
    return useQuery({
        queryKey: ['publishers', id],
        queryFn: () => publishersApi.getById(id),
        enabled: !!id,
    });
};

export const useCreatePublisher = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CreatePublisherRequest) => publishersApi.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['publishers'] });
        },
    });
};

export const useUpdatePublisher = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: UpdatePublisherRequest }) =>
            publishersApi.update(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['publishers'] });
        },
    });
};

export const useDeletePublisher = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => publishersApi.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['publishers'] });
        },
    });
};
