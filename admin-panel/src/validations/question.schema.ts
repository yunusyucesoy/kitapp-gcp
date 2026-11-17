import { z } from 'zod';
import { OptionLetter } from '../types/enums';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

export const questionSchema = z.object({
    image: z
        .custom<File>((val) => val instanceof File, "Görsel yüklemek zorunludur")
        .refine((file) => file.size <= MAX_FILE_SIZE, `Dosya boyutu 5MB'dan küçük olmalıdır.`)
        .refine(
            (file) => ACCEPTED_IMAGE_TYPES.includes(file.type),
            "Sadece .jpg, .jpeg, .png ve .webp formatları desteklenir."
        ),
    correctAnswer: z.nativeEnum(OptionLetter),
    answerNumber: z.number()
        .min(2, "Cevap sayısı en az 2 olmalıdır")
        .max(10, "Cevap sayısı en fazla 10 olabilir"),
    videoUrl: z.string().optional(),
    sequenceNumber: z.union([z.string(), z.number(), z.null(), z.undefined()])
        .transform((val) => {
            if (val === '' || val === null || val === undefined) return undefined;
            const num = Number(val);
            return isNaN(num) ? undefined : num;
        })
        .pipe(z.number().min(1, 'Sıra numarası en az 1 olmalıdır').optional()),
});

// For update, image is optional
export const updateQuestionSchema = questionSchema.extend({
    image: z
        .custom<File>((val) => val instanceof File, "Görsel yüklemek zorunludur")
        .optional()
        .refine((file) => !file || file.size <= MAX_FILE_SIZE, `Dosya boyutu 5MB'dan küçük olmalıdır.`)
        .refine(
            (file) => !file || ACCEPTED_IMAGE_TYPES.includes(file.type),
            "Sadece .jpg, .jpeg, .png ve .webp formatları desteklenir."
        ),
});

export const analysisSchema = z.object({
    hints: z.array(z.string()).optional(),
    explanation: z.string().optional(),
});

export type QuestionSchema = z.infer<typeof questionSchema>;
export type UpdateQuestionSchema = z.infer<typeof updateQuestionSchema>;
export type AnalysisSchema = z.infer<typeof analysisSchema>;
