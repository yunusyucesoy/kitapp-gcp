import { OptionLetter, AIAnalysisStatus } from './enums';
import type { TestResponse } from './test.types';

export interface QuestionResponse {
    id: number;
    /** Internal storage path; not directly fetchable. Render via AuthenticatedImage with entityType="question". */
    imageUrl: string;
    answerNumber: number;
    correctAnswer: OptionLetter;
    hints: string[];
    explanation: string;
    videoUrl: string | null;
    test: TestResponse;
    sequenceNumber: number;
    aiAnalysisStatus: AIAnalysisStatus;
}

export interface AIAnalysisStatusResponse {
    questionId: number;
    status: AIAnalysisStatus;
    message: string;
}

export interface CreateQuestionRequest {
    image: File;
    testId: number;
    correctAnswer: OptionLetter;
    answerNumber: number;
    videoUrl?: string;
    sequenceNumber?: number;
}

export interface UpdateQuestionRequest {
    image?: File;
    correctAnswer?: OptionLetter;
    answerNumber?: number;
    videoUrl?: string;
    sequenceNumber?: number;
}

export interface UpdateAnalysisRequest {
    hints?: string[];
    explanation?: string;
}
