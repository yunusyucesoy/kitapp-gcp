import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { questionsApi } from '../api/questions.api';
import { AIAnalysisStatus } from '../types/enums';
import type { CreateQuestionRequest, UpdateQuestionRequest, UpdateAnalysisRequest } from '../types/question.types';

export const useQuestionsByTest = (testId: number | null) => {
    return useQuery({
        queryKey: ['questions', testId],
        queryFn: () => questionsApi.getQuestionsByTest(testId!),
        enabled: !!testId,
    });
};

export const useQuestion = (questionId: number) => {
    return useQuery({
        queryKey: ['question', questionId],
        queryFn: () => questionsApi.getQuestion(questionId),
        enabled: !!questionId,
    });
};

export const useCreateQuestion = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CreateQuestionRequest) => questionsApi.createQuestion(data),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['questions', variables.testId] });
        },
    });
};

export const useUpdateQuestion = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: UpdateQuestionRequest }) =>
            questionsApi.updateQuestion(id, data),
        onSuccess: (_, { id }) => {
            queryClient.invalidateQueries({ queryKey: ['questions'] });
            queryClient.invalidateQueries({ queryKey: ['question', id] });
        },
    });
};

export const useDeleteQuestion = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => questionsApi.deleteQuestion(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['questions'] });
        },
    });
};

export const useUpdateAnalysis = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: UpdateAnalysisRequest }) =>
            questionsApi.updateAnalysis(id, data),
        onSuccess: (_, { id }) => {
            queryClient.invalidateQueries({ queryKey: ['question', id] });
            queryClient.invalidateQueries({ queryKey: ['question-ai-status', id] });
        },
    });
};

/**
 * Polls /questions/{id}/ai-status every 5s while status is PENDING/PROCESSING.
 * Stops polling when COMPLETED or FAILED. `enabled` lets callers (modal) control
 * lifecycle so we don't poll closed views.
 */
export const useQuestionAIStatus = (questionId: number | null, enabled: boolean = true) => {
    const queryClient = useQueryClient();
    return useQuery({
        queryKey: ['question-ai-status', questionId],
        queryFn: async () => {
            const status = await questionsApi.getAIStatus(questionId!);
            // When AI finishes, refetch the question to pick up new hints/explanation.
            if (
                status.status === AIAnalysisStatus.COMPLETED ||
                status.status === AIAnalysisStatus.FAILED
            ) {
                queryClient.invalidateQueries({ queryKey: ['question', questionId] });
            }
            return status;
        },
        enabled: enabled && !!questionId,
        refetchInterval: (query) => {
            const data = query.state.data;
            if (!data) return 5000;
            return data.status === AIAnalysisStatus.PENDING ||
                data.status === AIAnalysisStatus.PROCESSING
                ? 5000
                : false;
        },
        refetchIntervalInBackground: false,
    });
};
