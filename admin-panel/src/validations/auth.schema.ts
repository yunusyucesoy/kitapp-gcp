import { z } from 'zod';

export const loginSchema = z.object({
    identifier: z.string().min(1, 'Kullanıcı adı veya e-posta gereklidir'),
    password: z.string().min(1, 'Şifre gereklidir'),
});

export type LoginSchema = z.infer<typeof loginSchema>;
