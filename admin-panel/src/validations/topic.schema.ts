
import { z } from 'zod';

export const topicSchema = z.object({
    title: z.string().min(1, 'Başlık gereklidir').max(100, 'Başlık en fazla 100 karakter olabilir'),
    sequenceNumber: z.union([z.string(), z.number(), z.null(), z.undefined()])
        .transform((val) => {
            if (val === '' || val === null || val === undefined) return undefined;
            const num = Number(val);
            return isNaN(num) ? undefined : num;
        })
        .pipe(z.number().min(1, 'Sıra numarası en az 1 olmalıdır').optional()),
});

export type TopicSchema = z.infer<typeof topicSchema>;

