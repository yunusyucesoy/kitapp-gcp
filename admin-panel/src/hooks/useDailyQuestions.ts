import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dailyQuestionsApi } from '../api/dailyQuestions.api';
import type { CreateDailyQuestionRequest, UpdateDailyQuestionRequest } from '../types/dailyQuestion.types';

export const useDailyQuestions = () => {
    return useQuery({
        queryKey: ['dailyQuestions'],
        queryFn: dailyQuestionsApi.getAll,
    });
};

export const useDailyQuestion = (id: number) => {
    return useQuery({
        queryKey: ['dailyQuestions', id],
        queryFn: () => dailyQuestionsApi.getById(id),
        enabled: !!id,
    });
};

export const useCreateDailyQuestion = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CreateDailyQuestionRequest) => dailyQuestionsApi.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['dailyQuestions'] });
        },
    });
};

export const useUpdateDailyQuestion = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: UpdateDailyQuestionRequest }) =>
            dailyQuestionsApi.update(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['dailyQuestions'] });
        },
    });
};

export const useDeleteDailyQuestion = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => dailyQuestionsApi.delete(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['dailyQuestions'] });
        },
    });
};
