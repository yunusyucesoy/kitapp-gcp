/** Hem backend custom PageResponse (page) hem Spring Page (number) ile uyumlu */
export interface PageResponse<T> {
    content: T[];
    totalPages: number;
    totalElements: number;
    size: number;
    /** Mevcut sayfa indeksi. Backend kitaplar için `page`, satın alma için `number` döner. */
    number?: number;
    page?: number;
}

