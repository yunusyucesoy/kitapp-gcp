import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { bookCodesApi } from '../api/bookCodes.api';
import type { UpdateBookCodeRequest } from '../types/bookCode.types';

export const useBookCodesByBook = (bookId: number) => {
    return useQuery({
        queryKey: ['bookCodes', 'book', bookId],
        queryFn: () => bookCodesApi.getByBookId(bookId),
        enabled: !!bookId,
    });
};

export const useAddBookCodes = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ bookId, codes }: { bookId: number; codes: string[] }) =>
            bookCodesApi.addCodes(bookId, codes),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['bookCodes', 'book', variables.bookId] });
        },
    });
};

export const useUpdateBookCode = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ codeId, data }: { codeId: number; data: UpdateBookCodeRequest }) =>
            bookCodesApi.update(codeId, data),
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['bookCodes', 'book', data.bookId] });
        },
    });
};

export const useDeleteBookCode = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ codeId }: { codeId: number, bookId: number }) => bookCodesApi.delete(codeId),
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: ['bookCodes', 'book', variables.bookId] });
        },
    });
};
