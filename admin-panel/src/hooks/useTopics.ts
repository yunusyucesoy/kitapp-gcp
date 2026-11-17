import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { topicsApi } from '../api/topics.api';
import type { TopicRequest } from '../types/topic.types';

export const useTopicsByBook = (bookId: number | null) => {
    return useQuery({
        queryKey: ['topics', bookId],
        queryFn: () => topicsApi.getTopicsByBook(bookId!),
        enabled: !!bookId,
    });
};

export const useCreateTopic = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ bookId, data }: { bookId: number; data: TopicRequest }) =>
            topicsApi.createTopic(bookId, data),
        onSuccess: (_, { bookId }) => {
            queryClient.invalidateQueries({ queryKey: ['topics', bookId] });
        },
    });
};

export const useUpdateTopic = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: TopicRequest }) =>
            topicsApi.updateTopic(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['topics'] });
        },
    });
};

export const useDeleteTopic = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => topicsApi.deleteTopic(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['topics'] });
        },
    });
};
