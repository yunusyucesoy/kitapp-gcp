import { z } from 'zod';

export const publisherSchema = z.object({
    name: z.string().min(1, 'Yayınevi adı zorunludur').max(255, 'En fazla 255 karakter olabilir'),
    description: z.string().max(5000, 'En fazla 5000 karakter olabilir').optional(),
});

export type PublisherSchema = z.infer<typeof publisherSchema>;
