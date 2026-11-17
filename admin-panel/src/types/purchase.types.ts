export const PurchaseStatus = {
    PENDING: 'PENDING',
    COMPLETED: 'COMPLETED',
    FAILED: 'FAILED',
    CANCELLED: 'CANCELLED',
    REFUNDED: 'REFUNDED',
} as const;

export type PurchaseStatus = (typeof PurchaseStatus)[keyof typeof PurchaseStatus];

export interface PurchaseItemResponse {
    id: number;
    bookId: number;
    bookTitle: string;
    bookCoverImageUrl: string;
    bookPublisher: string | null;
    price: number;
    discountAmount: number;
    finalPrice: number;
}

export interface PurchaseResponse {
    id: number;
    userId: number;
    userName: string;
    userUsername?: string;

    totalPrice: number;
    totalDiscount: number;
    finalPrice: number;
    itemCount: number;

    discountCode: string | null;

    purchaseDate: string;
    status: PurchaseStatus;
    transactionId: string;
    paymentMethod: string;
    infoMessage: string | null;

    items: PurchaseItemResponse[];
}

