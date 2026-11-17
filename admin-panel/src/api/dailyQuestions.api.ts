import api from './axios';
import type { DailyQuestionResponse, CreateDailyQuestionRequest, UpdateDailyQuestionRequest } from '../types/dailyQuestion.types';

export const dailyQuestionsApi = {
    getAll: async (): Promise<DailyQuestionResponse[]> => {
        const response = await api.get<DailyQuestionResponse[]>('/daily-questions/all');
        return response.data;
    },

    getById: async (questionId: number): Promise<DailyQuestionResponse> => {
        const response = await api.get<DailyQuestionResponse>(`/daily-questions/${questionId}`);
        return response.data;
    },

    create: async (data: CreateDailyQuestionRequest): Promise<DailyQuestionResponse> => {
        const formData = new FormData();
        formData.append('image', data.image);
        formData.append('answerNumber', data.answerNumber.toString());
        formData.append('correctAnswer', data.correctAnswer);
        formData.append('displayDate', data.displayDate);
        formData.append('startTime', data.startTime);
        formData.append('endTime', data.endTime);

        if (data.videoUrl) formData.append('videoUrl', data.videoUrl);
        if (data.explanation) formData.append('explanation', data.explanation);

        const response = await api.post<DailyQuestionResponse>('/daily-questions/create', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        return response.data;
    },

    update: async (questionId: number, data: UpdateDailyQuestionRequest): Promise<DailyQuestionResponse> => {
        const formData = new FormData();
        if (data.image) formData.append('image', data.image);
        if (data.answerNumber) formData.append('answerNumber', data.answerNumber.toString());
        if (data.correctAnswer) formData.append('correctAnswer', data.correctAnswer);
        if (data.videoUrl !== undefined) formData.append('videoUrl', data.videoUrl);
        if (data.explanation !== undefined) formData.append('explanation', data.explanation);
        if (data.displayDate) formData.append('displayDate', data.displayDate);
        if (data.startTime) formData.append('startTime', data.startTime);
        if (data.endTime) formData.append('endTime', data.endTime);
        if (data.active !== undefined) formData.append('active', data.active.toString());

        const response = await api.put<DailyQuestionResponse>(`/daily-questions/${questionId}`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        return response.data;
    },

    delete: async (questionId: number): Promise<void> => {
        await api.delete(`/daily-questions/${questionId}`);
    },
};
