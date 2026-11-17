export interface TopicResponse {
    id: number;
    title: string;
    numberOfTests: number;
    numberOfQuestions: number;
    sequenceNumber: number;
}

export interface TopicRequest {
    title: string;
    sequenceNumber?: number;
}
