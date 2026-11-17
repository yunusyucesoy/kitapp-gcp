import api from './axios';
import type { TestResponse, TestRequest } from '../types/test.types';

export const testsApi = {
    getTestsByTopic: async (topicId: number): Promise<TestResponse[]> => {
        const response = await api.get<TestResponse[]>(`/tests/by-topic/${topicId}`);
        return response.data;
    },

    getTest: async (testId: number): Promise<TestResponse> => {
        const response = await api.get<TestResponse>(`/tests/${testId}`);
        return response.data;
    },

    createTest: async (topicId: number, data: TestRequest): Promise<TestResponse> => {
        const response = await api.post<TestResponse>(`/tests/add/${topicId}`, data);
        return response.data;
    },

    updateTest: async (testId: number, data: TestRequest): Promise<void> => {
        await api.put(`/tests/update/${testId}`, data);
    },

    deleteTest: async (testId: number): Promise<void> => {
        await api.delete(`/tests/delete/${testId}`);
    },
};
