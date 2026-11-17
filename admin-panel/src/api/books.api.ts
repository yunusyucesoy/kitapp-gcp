import api from './axios';
import type { PageResponse } from '../types/common.types';
import type {
    BookAdminListResponse,
    BookRequest,
    BookFiltersResponse,
} from '../types/book.types';

export interface BookCreateResponse {
    id: number;
    title: string;
    publisher: string;
    coverImageUrl: string;
    paid: boolean;
    numberOfTopics?: number;
    numberOfTests?: number;
    numberOfQuestions?: number;
}

export const booksApi = {
    /**
     * Admin paneli kitap listesi.
     * Backend: GET /api/books/admin → PageResponse<BookAdminListResponse>.
     * Mağaza endpoint'i (`/store`) öğrenci tarafı için; admin bunu kullanmaz.
     */
    getBooks: async (params: {
        query?: string;
        examTypes?: string[];
        gradeLevels?: string[];
        lessonTypes?: string[];
        page?: number;
        size?: number;
    }): Promise<PageResponse<BookAdminListResponse>> => {
        const response = await api.get<PageResponse<BookAdminListResponse>>('/books/admin', {
            params: {
                ...params,
                examTypes: params.examTypes?.join(','),
                gradeLevels: params.gradeLevels?.join(','),
                lessonTypes: params.lessonTypes?.join(','),
            },
        });
        return response.data;
    },

    /** Admin paneli kitap detayı. Backend: GET /api/books/admin/{id}. */
    getBook: async (id: number): Promise<BookAdminListResponse> => {
        const response = await api.get<BookAdminListResponse>(`/books/admin/${id}`);
        return response.data;
    },

    createBook: async (data: BookRequest): Promise<BookCreateResponse> => {
        const response = await api.post<BookCreateResponse>('/books/add', data);
        return response.data;
    },

    updateBook: async (id: number, data: BookRequest): Promise<void> => {
        await api.put(`/books/${id}`, data);
    },

    deleteBook: async (id: number): Promise<void> => {
        await api.delete(`/books/${id}`);
    },

    getFilters: async (): Promise<BookFiltersResponse> => {
        const response = await api.get<BookFiltersResponse>('/books/filters');
        return response.data;
    },

    countData: async (bookId: number): Promise<string> => {
        const response = await api.post<{ message: string }>(`/books/${bookId}/count`);
        return response.data.message;
    },

    /**
     * Upload (or replace) the cover image of a book via the dedicated endpoint.
     * Backend builds the storage path itself (books/{id}/cover-{rand8}.{ext})
     * and updates the book's coverImageUrl. Render the result via
     * AuthenticatedImage with entityType="book-cover".
     */
    uploadCover: async (bookId: number, file: File): Promise<BookAdminListResponse> => {
        const formData = new FormData();
        formData.append('file', file);
        const response = await api.post<BookAdminListResponse>(
            `/books/${bookId}/cover`,
            formData,
            { headers: { 'Content-Type': 'multipart/form-data' } },
        );
        return response.data;
    },
};
