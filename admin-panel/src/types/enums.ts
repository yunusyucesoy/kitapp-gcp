export const Role = {
    STUDENT: 'STUDENT',
    TEACHER: 'TEACHER',
    PARENT: 'PARENT',
    ADMIN: 'ADMIN',
    SUPER_ADMIN: 'SUPER_ADMIN',
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const DiscountType = {
    PERCENTAGE: 'PERCENTAGE',
    FIXED_AMOUNT: 'FIXED_AMOUNT',
} as const;
export type DiscountType = (typeof DiscountType)[keyof typeof DiscountType];

export const ExamType = {
    LGS: 'LGS',
    YKS: 'YKS',
    KPSS: 'KPSS',
    DIGER: 'DIGER',
} as const;
export type ExamType = (typeof ExamType)[keyof typeof ExamType];

export const GradeLevel = {
    G5: 'G5',
    G6: 'G6',
    G7: 'G7',
    G8: 'G8',
    G9: 'G9',
    G10: 'G10',
    G11: 'G11',
    G12: 'G12',
    MEZUN: 'MEZUN',
} as const;
export type GradeLevel = (typeof GradeLevel)[keyof typeof GradeLevel];

export const LessonType = {
    MATHEMATICS: 'MATHEMATICS',
    PHYSICS: 'PHYSICS',
    CHEMISTRY: 'CHEMISTRY',
    BIOLOGY: 'BIOLOGY',
    SCIENCE: 'SCIENCE',
    HISTORY: 'HISTORY',
    GEOGRAPHY: 'GEOGRAPHY',
    PHILOSOPHY: 'PHILOSOPHY',
    RELIGION: 'RELIGION',
    LITERATURE: 'LITERATURE',
    CIVICS: 'CIVICS',
    TURKISH_HISTORY: 'TURKISH_HISTORY',
    FOREIGN_LANGUAGE: 'FOREIGN_LANGUAGE',
    LANGUAGE: 'LANGUAGE',
    ART: 'ART',
    MUSIC: 'MUSIC',
    OTHER: 'OTHER',
} as const;
export type LessonType = (typeof LessonType)[keyof typeof LessonType];

export const OptionLetter = {
    A: 'A',
    B: 'B',
    C: 'C',
    D: 'D',
    E: 'E',
} as const;
export type OptionLetter = (typeof OptionLetter)[keyof typeof OptionLetter];

export const AIAnalysisStatus = {
    PENDING: 'PENDING',
    PROCESSING: 'PROCESSING',
    COMPLETED: 'COMPLETED',
    FAILED: 'FAILED',
} as const;
export type AIAnalysisStatus = (typeof AIAnalysisStatus)[keyof typeof AIAnalysisStatus];
