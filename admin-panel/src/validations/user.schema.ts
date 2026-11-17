import { z } from 'zod';
import { strongPasswordSchema } from './password.schema';

const PHONE_PATTERN = /^\+?[0-9]{10,13}$/;
const USERNAME_PATTERN = /^[a-zA-Z0-9_]+$/;

export const adminUserSchema = z.object({
    firstName: z
        .string()
        .min(2, 'Ad en az 2 karakter olmalıdır')
        .max(50, 'Ad en fazla 50 karakter olabilir'),
    lastName: z
        .string()
        .min(2, 'Soyad en az 2 karakter olmalıdır')
        .max(50, 'Soyad en fazla 50 karakter olabilir'),
    email: z
        .email('Geçerli bir email adresi giriniz')
        .min(1, 'Email zorunludur')
        .max(100, 'Email en fazla 100 karakter olabilir'),
    phoneNumber: z
        .string()
        .min(1, 'Telefon numarası zorunludur')
        .regex(PHONE_PATTERN, 'Geçersiz telefon numarası (örn: +905551234567 veya 5551234567)'),
    username: z
        .string()
        .min(3, 'Kullanıcı adı en az 3 karakter olmalıdır')
        .max(30, 'Kullanıcı adı en fazla 30 karakter olabilir')
        .regex(USERNAME_PATTERN, 'Sadece harf, rakam ve alt çizgi kullanılabilir'),
    password: strongPasswordSchema,
    role: z.enum(['ADMIN', 'SUPER_ADMIN'], { message: 'Rol seçiniz' }),
    /** Backend Gender enum ile birebir. Panel'de zorunlu (backend opsiyonel kabul ediyor ama biz tam veri istiyoruz). */
    gender: z.enum(['KADIN', 'ERKEK', 'DIGER'], { message: 'Cinsiyet seçiniz' }),
    /** İl adı. Panel'de zorunlu. */
    city: z
        .string()
        .min(1, 'Şehir zorunludur')
        .max(50, 'Şehir en fazla 50 karakter olabilir'),
});

export type AdminUserSchema = z.infer<typeof adminUserSchema>;
