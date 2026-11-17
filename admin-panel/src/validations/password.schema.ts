import { z } from 'zod';

/**
 * Şifre validasyonu için tek kaynak (panel genelinde DRY).
 * Backend `@ValidPassword` (PasswordValidator.java) ile birebir aynı kural:
 * - 8-100 karakter
 * - En az 1 küçük harf, 1 büyük harf, 1 rakam, 1 özel karakter
 * Backend regex: ^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,100}$
 */
export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,100}$/;

export const PASSWORD_RULE_TEXT =
    'Şifre en az 8 karakter olmalı; büyük/küçük harf, rakam ve özel karakter içermelidir.';

/**
 * Yeni şifre alanı (admin oluştururken, şifre değiştirirken).
 * `currentPassword` (login akışı veya change-password "mevcut şifre") için kullanma —
 * eski hesaplar zayıf şifreyle login olmuş olabilir.
 */
export const strongPasswordSchema = z
    .string()
    .min(1, 'Şifre boş olamaz')
    .max(100, 'Şifre en fazla 100 karakter olabilir')
    .regex(PASSWORD_REGEX, PASSWORD_RULE_TEXT);

/**
 * Profil: şifre değiştirme (mevcut + yeni + onay).
 * - currentPassword: regex uygulanmaz (eski hesap zayıf şifreyle login olmuş olabilir)
 * - newPassword: strongPasswordSchema
 * - confirmPassword: NotBlank, equals newPassword
 * - newPassword !== currentPassword
 */
export const changePasswordSchema = z
    .object({
        currentPassword: z.string().min(1, 'Mevcut şifre boş olamaz'),
        newPassword: strongPasswordSchema,
        confirmPassword: z.string().min(1, 'Şifre doğrulama boş olamaz'),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
        message: 'Yeni şifre ve doğrulama eşleşmiyor',
        path: ['confirmPassword'],
    })
    .refine((data) => data.currentPassword !== data.newPassword, {
        message: 'Yeni şifre, mevcut şifreyle aynı olamaz',
        path: ['newPassword'],
    });

export type ChangePasswordSchema = z.infer<typeof changePasswordSchema>;
