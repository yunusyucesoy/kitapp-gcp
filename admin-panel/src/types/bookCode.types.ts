export interface BookCodeResponse {
    id: number;
    code: string;
    used: boolean;
    bookId: number;
    bookTitle: string;
    usedByUserId: number | null;
    usedByUsername: string | null;
}

export interface UpdateBookCodeRequest {
    code: string;
}

export interface AddBookCodesResponse {
    message: string;
}
