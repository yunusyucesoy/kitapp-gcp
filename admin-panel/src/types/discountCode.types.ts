import { DiscountType } from './enums';

export interface DiscountCodeResponse {
    id: number;
    code: string;
    description: string;
    discountType: DiscountType;
    discountValue: number;
    usageLimit: number;
    usedCount: number;
    minCartTotal: number | null;
    maxCartTotal: number | null;
    validFrom: string; // ISO datetime
    validUntil: string; // ISO datetime
    isActive: boolean;
    applicablePublishers: {
        id: number;
        name: string;
    }[] | null;
    applicableBooks: {
        id: number;
        title: string;
    }[] | null;
    applicableUsernames: string[] | null;
    maxUsagePerUser: number | null;
    createdAt: string;
    updatedAt: string;
}

export interface DiscountCodeRequest {
    code: string;
    description: string;
    discountType: DiscountType;
    discountValue: number;
    usageLimit: number;
    minCartTotal?: number;
    maxCartTotal?: number;
    validFrom: string; // ISO datetime
    validUntil: string; // ISO datetime
    isActive?: boolean;
    applicablePublisherIds?: number[];
    applicableBookIds?: number[];
    maxUsagePerUser?: number;
    applicableUsernames?: string[];
}

export interface DiscountCodeUsageResponse {
    id: number;
    userId: number;
    username: string;
    email: string;
    usedAt: string; // ISO datetime
    transactionId: string | null;
}
