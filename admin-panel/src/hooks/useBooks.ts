import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { booksApi } from '../api/books.api';
import type { BookRequest } from '../types/book.types';

export const useBooks = (params: {
    query?: string;
    examTypes?: string[];
    gradeLevels?: string[];
    lessonTypes?: string[];
    page?: number;
    size?: number;
}) => {
    return useQuery({
        queryKey: ['books', 'admin', params],
        queryFn: () => booksApi.getBooks(params),
    });
};

export const useBook = (id: number) => {
    return useQuery({
        queryKey: ['books', 'admin', id],
        queryFn: () => booksApi.getBook(id),
        enabled: !!id,
    });
};

export const useCreateBook = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: BookRequest) => booksApi.createBook(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['books'] });
        },
    });
};

export const useUpdateBook = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: number; data: BookRequest }) =>
            booksApi.updateBook(id, data),
        onSuccess: (_, { id }) => {
            queryClient.invalidateQueries({ queryKey: ['books'] });
            queryClient.invalidateQueries({ queryKey: ['books', id] });
        },
    });
};

export const useDeleteBook = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: number) => booksApi.deleteBook(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['books'] });
        },
    });
};

export const useUploadBookCover = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ bookId, file }: { bookId: number; file: File }) =>
            booksApi.uploadCover(bookId, file),
        onSuccess: (_, { bookId }) => {
            queryClient.invalidateQueries({ queryKey: ['books'] });
            queryClient.invalidateQueries({ queryKey: ['books', bookId] });
        },
    });
};

export const useBookFilters = () => {
    return useQuery({
        queryKey: ['bookFilters'],
        queryFn: () => booksApi.getFilters(),
    });
};
