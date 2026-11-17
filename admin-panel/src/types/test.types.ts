export interface TestResponse {
    id: number;
    title: string;
    numberOfQuestions: number;
    sequenceNumber: number;
}

export interface TestRequest {
    title: string;
    sequenceNumber?: number;
}
