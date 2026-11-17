import api from './axios';
import type { PublisherResponse, CreatePublisherRequest, UpdatePublisherRequest } from '../types/publisher.types';

export const publishersApi = {
    getAll: async (): Promise<PublisherResponse[]> => {
        const response = await api.get<PublisherResponse[]>('/publishers');
        return response.data;
    },

    getById: async (id: number): Promise<PublisherResponse> => {
        const response = await api.get<PublisherResponse>(`/publishers/${id}`);
        return response.data;
    },

    create: async (data: CreatePublisherRequest): Promise<PublisherResponse> => {
        const response = await api.post<PublisherResponse>('/publishers', data);
        return response.data;
    },

    update: async (id: number, data: UpdatePublisherRequest): Promise<PublisherResponse> => {
        const response = await api.put<PublisherResponse>(`/publishers/${id}`, data);
        return response.data;
    },

    delete: async (id: number): Promise<void> => {
        await api.delete(`/publishers/${id}`);
    },
};
