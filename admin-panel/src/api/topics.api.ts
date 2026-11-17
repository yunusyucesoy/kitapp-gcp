import api from './axios';
import type { TopicResponse, TopicRequest } from '../types/topic.types';

export const topicsApi = {
    getTopicsByBook: async (bookId: number): Promise<TopicResponse[]> => {
        const response = await api.get<TopicResponse[]>(`/topics/by-book/${bookId}`);
        return response.data;
    },

    createTopic: async (bookId: number, data: TopicRequest): Promise<TopicResponse> => {
        const response = await api.post<TopicResponse>(`/topics/add/${bookId}`, data);
        return response.data;
    },

    updateTopic: async (topicId: number, data: TopicRequest): Promise<void> => {
        await api.put(`/topics/update/${topicId}`, data);
    },

    deleteTopic: async (topicId: number): Promise<void> => {
        await api.delete(`/topics/delete/${topicId}`);
    },
};
