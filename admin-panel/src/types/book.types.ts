import type { ExamType, GradeLevel, LessonType } from './enums';

/**
 * Admin paneli için kitap listeleme/detay DTO'su.
 * Backend `/api/books/admin` ve `/api/books/admin/{id}` endpoint'leri bu shape'i döndürür.
 * Mağaza endpoint'inden farklı: gradeLevel/examType/lessonType label değil enum,
 * description ve numberOf{Topics,Tests,Questions} dahil. Render: AuthenticatedImage entityType="book-cover".
 */
export interface BookAdminListResponse {
    id: number;
    title: string;
    publisherId: number | null;
    publisher: string | null;
    coverImageUrl: string | null;
    paid: boolean;
    price: number | null;
    description: string | null;
    gradeLevel: GradeLevel;
    examType: ExamType;
    lessonType: LessonType;
    numberOfTopics: number;
    numberOfTests: number;
    numberOfQuestions: number;
}

export interface BookRequest {
    title: string;
    publisherId: number;
    publisher?: string;
    coverImageUrl?: string;
    paid: boolean;
    gradeLevel: GradeLevel;
    examType: ExamType;
    lessonType: LessonType;
    price?: number;
    description?: string;
}

export interface FilterOption {
    code: string;
    label: string;
}

export interface BookFiltersResponse {
    gradeLevels: FilterOption[];
    examTypes: FilterOption[];
    lessonTypes: FilterOption[];
}
