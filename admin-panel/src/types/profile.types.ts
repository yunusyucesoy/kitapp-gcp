import type { User } from './auth.types';

/**
 * Backend `GET /api/profile/me` döndürdüğü `UserResponse`'ın admin için
 * anlamlı olan kısımları. `gradeLevel`, `examType`, `fieldType`, `schoolType`,
 * `currentStreak`, `longestStreak`, `streakUpdated` alanları sadece
 * `StudentProfile`'lı kullanıcılar için doludur — admin/super-admin'de her
 * zaman null/0 döner, bu yüzden tipte yer almıyor.
 */
export interface ProfileResponse extends User {
    gender?: string | null;
    city?: string | null;
}

export interface UpdatePasswordRequest {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}
