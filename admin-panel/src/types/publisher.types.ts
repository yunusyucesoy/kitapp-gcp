export interface PublisherResponse {
    id: number;
    name: string;
    description?: string;
    bookCount: number;
}

export interface CreatePublisherRequest {
    name: string;
    description?: string;
}

export interface UpdatePublisherRequest {
    name: string;
    description?: string;
}
