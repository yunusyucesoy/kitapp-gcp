import api from './axios';
import type { BookCodeResponse, UpdateBookCodeRequest, AddBookCodesResponse } from '../types/bookCode.types';

export const bookCodesApi = {
    getAll: async (): Promise<BookCodeResponse[]> => {
        const response = await api.get<BookCodeResponse[]>('/admin/book-codes');
        return response.data;
    },

    getByBookId: async (bookId: number): Promise<BookCodeResponse[]> => {
        const response = await api.get<BookCodeResponse[]>(`/admin/book-codes/book/${bookId}`);
        return response.data;
    },

    addCodes: async (bookId: number, codes: string[]): Promise<AddBookCodesResponse> => {
        const response = await api.post<AddBookCodesResponse>(`/admin/book-codes/book/${bookId}`, codes);
        return response.data;
    },

    update: async (codeId: number, data: UpdateBookCodeRequest): Promise<BookCodeResponse> => {
        const response = await api.put<BookCodeResponse>(`/admin/book-codes/${codeId}`, data);
        return response.data;
    },

    delete: async (codeId: number): Promise<{ message: string }> => {
        const response = await api.delete<{ message: string }>(`/admin/book-codes/${codeId}`);
        return response.data;
    },
};
