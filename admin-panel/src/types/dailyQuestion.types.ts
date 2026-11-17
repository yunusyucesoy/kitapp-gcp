import { OptionLetter } from './enums';

export interface DailyQuestionResponse {
    id: number;
    /** Internal storage path; not directly fetchable. Render via AuthenticatedImage with entityType="daily-question". */
    imageUrl: string;
    answerNumber: number;
    videoUrl: string | null;
    displayDate: string; // YYYY-MM-DD
    startTime: string; // HH:mm:ss
    endTime: string; // HH:mm:ss
    active: boolean;
    hasUserAnswered: boolean;
    userAnswer?: {
        selectedAnswer: OptionLetter;
        answeredAt: string;
    } | null;
    afterEndTime?: {
        correctAnswer: OptionLetter;
        explanation: string;
        statistics: {
            totalAnswers: number;
            distribution: Record<OptionLetter, number>;
        };
    } | null;
    errorMessage: string | null;
    // Admin specific: always available in detail view
    correctAnswer?: OptionLetter;
    explanation?: string;
}

export interface CreateDailyQuestionRequest {
    image: File;
    answerNumber: number;
    correctAnswer: OptionLetter;
    videoUrl?: string;
    explanation?: string;
    displayDate: string;
    startTime: string;
    endTime: string;
}

export interface UpdateDailyQuestionRequest {
    image?: File;
    answerNumber?: number;
    correctAnswer?: OptionLetter;
    videoUrl?: string;
    explanation?: string;
    displayDate?: string;
    startTime?: string;
    endTime?: string;
    active?: boolean;
}
