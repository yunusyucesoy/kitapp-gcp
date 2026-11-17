import { z } from 'zod';
import { DiscountType } from '../types/enums';

export const discountCodeSchema = z.object({
    code: z.string().min(1, 'İndirim kodu zorunludur').max(50, 'En fazla 50 karakter olabilir'),
    description: z.string().min(1, 'Açıklama zorunludur').max(500, 'En fazla 500 karakter olabilir'),
    discountType: z.nativeEnum(DiscountType),
    discountValue: z.number().min(0, 'İndirim değeri 0\'dan küçük olamaz'),
    usageLimit: z.number().min(1, 'Kullanım limiti en az 1 olmalıdır'),
    minCartTotal: z.number().min(0).optional(),
    maxCartTotal: z.number().min(0).optional(),
    validFrom: z.string().refine((val) => !isNaN(Date.parse(val)), 'Geçerli bir tarih giriniz'),
    validUntil: z.string().refine((val) => !isNaN(Date.parse(val)), 'Geçerli bir tarih giriniz'),
    isActive: z.boolean().optional(),
    applicablePublisherIds: z.array(z.number()).optional(),
    applicableBookIds: z.array(z.number()).optional(),
    maxUsagePerUser: z.number().min(1).optional(),
    applicableUsernames: z.preprocess((val) => {
        if (typeof val !== 'string') {
            return val;
        }
        const parts = val
            .split(',')
            .map((s) => s.trim())
            .filter((s) => s.length > 0);
        return parts.length > 0 ? parts : undefined;
    }, z.array(z.string()).optional()),
}).refine((data) => {
    if (data.discountType === DiscountType.PERCENTAGE && data.discountValue > 100) {
        return false;
    }
    return true;
}, {
    message: 'Yüzdelik indirim 100\'den büyük olamaz',
    path: ['discountValue'],
}).refine((data) => {
    const start = new Date(data.validFrom);
    const end = new Date(data.validUntil);
    return end > start;
}, {
    message: 'Bitiş tarihi başlangıç tarihinden sonra olmalıdır',
    path: ['validUntil'],
}).refine((data) => {
    const end = new Date(data.validUntil);
    // validUntil must be in the future (backend: Europe/Istanbul; burada sadece "şu andan sonra" kontrolü yapıyoruz)
    return end.getTime() > Date.now();
}, {
    message: 'Bitiş tarihi geçmiş bir tarih olamaz',
    path: ['validUntil'],
}).refine((data) => {
    if (data.minCartTotal !== undefined && data.maxCartTotal !== undefined) {
        // Backend: minCartTotal <= maxCartTotal serbest, sadece min > max yasak
        return data.minCartTotal <= data.maxCartTotal;
    }
    return true;
}, {
    message: 'Minimum sepet tutarı, maksimum sepet tutarından büyük olamaz',
    path: ['minCartTotal'],
});

export type DiscountCodeSchema = z.infer<typeof discountCodeSchema>;
