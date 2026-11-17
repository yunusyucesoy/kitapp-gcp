export type AdminCreatableRole = 'ADMIN' | 'SUPER_ADMIN';

export interface AdminUserRequest {
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
    username: string;
    password: string;
    role: AdminCreatableRole;
    /** Backend Gender enum: 'KADIN' | 'ERKEK' | 'DIGER'. Panel'de zorunlu. */
    gender: 'KADIN' | 'ERKEK' | 'DIGER';
    /** İl adı. Panel'de zorunlu. */
    city: string;
}

/**
 * Backend `UserResponse` admin/super-admin için döndürdüğünde
 * gradeLevel/examType/fieldType/schoolType/currentStreak/longestStreak/streakUpdated
 * alanları her zaman null/0 gelir (StudentProfile yok). Bu alanlar tipte yer almıyor.
 */
export interface AdminUserResponse {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    phoneNumber: string;
    username: string;
    role: string;
    gender?: string | null;
    city?: string | null;
}
