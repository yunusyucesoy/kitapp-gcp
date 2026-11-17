import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { testsApi } from '../api/tests.api';
import type { TestRequest } from '../types/test.types';

export const useTestsByTopic = (topicId: number | null) => {
    return useQuery({
        queryKey: ['tests', topicId],
        queryFn: () => testsApi.getTestsByTopic(topicId!),
        enabled: !!topicId,
    });
};

export const useTest = (testId: number) => {
    return useQuery({
        queryKey: ['test', testId],
        queryFn: () => testsApi.getTest(testId),
        enabled: !!testId,
    });
};

export const useCreateTest = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ topicId, data }: { topicId: number; data: TestRequest }) =>
            testsApi.createTest(topicId, data),
        onSuccess: (_, { topicId }) => {
            queryClient.invalidateQueries({ queryKey: ['tests', topicId] });
        },
    });
};

export const useUpdateTest = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: TestRequest }) =>
            testsApi.updateTest(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tests'] });
            queryClient.invalidateQueries({ queryKey: ['test'] });
        },
    });
};

export const useDeleteTest = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => testsApi.deleteTest(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['tests'] });
        },
    });
};
