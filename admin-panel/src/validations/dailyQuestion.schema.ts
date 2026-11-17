import { z } from 'zod';
import { OptionLetter } from '../types/enums';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

export const dailyQuestionSchema = z.object({
    image: z
        .custom<File>((val) => val instanceof File, "Görsel yüklemek zorunludur")
        .refine((file) => file.size <= MAX_FILE_SIZE, `Dosya boyutu 5MB'dan küçük olmalıdır.`)
        .refine(
            (file) => ACCEPTED_IMAGE_TYPES.includes(file.type),
            "Sadece .jpg, .jpeg, .png ve .webp formatları desteklenir."
        ),
    answerNumber: z.number()
        .min(2, "Cevap sayısı en az 2 olmalıdır")
        .max(10, "Cevap sayısı en fazla 10 olabilir"),
    correctAnswer: z.nativeEnum(OptionLetter),
    videoUrl: z.string().optional(),
    explanation: z.string().optional(),
    displayDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Geçerli bir tarih giriniz (YYYY-MM-DD)"),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Geçerli bir saat giriniz (HH:mm)"),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "Geçerli bir saat giriniz (HH:mm)"),
    active: z.boolean().optional(),
}).refine((data) => {
    return data.endTime > data.startTime;
}, {
    message: "Bitiş saati başlangıç saatinden sonra olmalıdır",
    path: ["endTime"],
});

export const updateDailyQuestionSchema = dailyQuestionSchema.partial().extend({
    image: z.custom<File>().optional(),
    displayDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Geçerli bir tarih giriniz (YYYY-MM-DD)").optional(),
    startTime: z.string().regex(/^\d{2}:\d{2}$/, "Geçerli bir saat giriniz (HH:mm)").optional(),
    endTime: z.string().regex(/^\d{2}:\d{2}$/, "Geçerli bir saat giriniz (HH:mm)").optional(),
}).refine((data) => {
    if (data.startTime && data.endTime) {
        return data.endTime > data.startTime;
    }
    return true;
}, {
    message: "Bitiş saati başlangıç saatinden sonra olmalıdır",
    path: ["endTime"],
});

export type DailyQuestionSchema = z.infer<typeof dailyQuestionSchema>;
