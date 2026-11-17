import { z } from 'zod';
import { ExamType, GradeLevel, LessonType } from '../types/enums';

export const bookSchema = z.object({
    title: z.string().min(1, 'Başlık gereklidir'),
    publisher: z.string().optional(),
    publisherId: z.number().optional(),
    coverImageUrl: z.string().optional(),
    paid: z.boolean(),
    gradeLevel: z.nativeEnum(GradeLevel),
    examType: z.nativeEnum(ExamType),
    lessonType: z.nativeEnum(LessonType),
    price: z.number().optional(),
    description: z.string().optional(),
}).refine((data) => {
    if (data.paid && (data.price === undefined || data.price <= 0)) {
        return false;
    }
    return true;
}, {
    message: 'Ücretli kitaplar için geçerli bir fiyat girilmelidir',
    path: ['price'],
});

export type BookSchema = z.infer<typeof bookSchema>;
