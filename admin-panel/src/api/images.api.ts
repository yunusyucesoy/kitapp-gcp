/**
 * Image endpoint helpers.
 *
 * Backend stores image files under nested logical paths (e.g.
 * `books/{bookId}/topics/{topicId}/tests/{testId}/q-{qId}-{rand8}.png`).
 * The legacy `/api/files/{filename}` endpoint cannot serve these because
 * the path variable doesn't accept slashes. Always render images via the
 * entity-id endpoints below — the server resolves the storage path from
 * the database.
 */
export const imagesApi = {
    /** Authenticated + owner/admin only. Streams paid question images. */
    questionImagePath: (questionId: number) => `/questions/${questionId}/image`,

    /** Public. Daily question images are not paid content. */
    dailyQuestionImagePath: (dailyQuestionId: number) =>
        `/daily-questions/${dailyQuestionId}/image`,

    /** Public. Book cover thumbnails. */
    bookCoverPath: (bookId: number) => `/books/${bookId}/cover`,
};

export type ImageEntityType = 'question' | 'daily-question' | 'book-cover';

export const imageEndpointFor = (entityType: ImageEntityType, entityId: number): string => {
    switch (entityType) {
        case 'question':
            return imagesApi.questionImagePath(entityId);
        case 'daily-question':
            return imagesApi.dailyQuestionImagePath(entityId);
        case 'book-cover':
            return imagesApi.bookCoverPath(entityId);
    }
};
