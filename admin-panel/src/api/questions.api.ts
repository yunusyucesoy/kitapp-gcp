import api from './axios';
import type { QuestionResponse, CreateQuestionRequest, UpdateQuestionRequest, UpdateAnalysisRequest, AIAnalysisStatusResponse } from '../types/question.types';

export const questionsApi = {
    getQuestionsByTest: async (testId: number): Promise<QuestionResponse[]> => {
        const response = await api.get<QuestionResponse[]>(`/questions/by-test/${testId}`);
        return response.data;
    },

    getQuestion: async (questionId: number): Promise<QuestionResponse> => {
        const response = await api.get<QuestionResponse>(`/questions/${questionId}`);
        return response.data;
    },

    getAIStatus: async (questionId: number): Promise<AIAnalysisStatusResponse> => {
        const response = await api.get<AIAnalysisStatusResponse>(`/questions/${questionId}/ai-status`);
        return response.data;
    },

    createQuestion: async (data: CreateQuestionRequest): Promise<QuestionResponse> => {
        const formData = new FormData();
        formData.append('image', data.image);
        formData.append('testId', data.testId.toString());
        formData.append('correctAnswer', data.correctAnswer);
        formData.append('answerNumber', data.answerNumber.toString());
        if (data.videoUrl) formData.append('videoUrl', data.videoUrl);
        if (data.sequenceNumber) formData.append('sequenceNumber', data.sequenceNumber.toString());

        const response = await api.post<QuestionResponse>('/questions/add', formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        return response.data;
    },

    updateQuestion: async (questionId: number, data: UpdateQuestionRequest): Promise<void> => {
        const formData = new FormData();
        if (data.image) formData.append('image', data.image);
        if (data.correctAnswer) formData.append('correctAnswer', data.correctAnswer);
        if (data.answerNumber) formData.append('answerNumber', data.answerNumber.toString());
        if (data.videoUrl !== undefined) formData.append('videoUrl', data.videoUrl);
        if (data.sequenceNumber) formData.append('sequenceNumber', data.sequenceNumber.toString());

        await api.put(`/questions/${questionId}`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
    },

    deleteQuestion: async (questionId: number): Promise<void> => {
        await api.delete(`/questions/${questionId}`);
    },

    updateAnalysis: async (questionId: number, data: UpdateAnalysisRequest): Promise<void> => {
        await api.put(`/questions/${questionId}/analysis`, data);
    },
};
