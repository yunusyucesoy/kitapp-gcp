import React from 'react';
import { useForm, Controller, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { discountCodeSchema, type DiscountCodeSchema } from '../../validations/discountCode.schema';
import { DiscountType } from '../../types/enums';
import { usePublishers } from '../../hooks/usePublishers';
import { useBooks } from '../../hooks/useBooks';
import MultiSelect from '../common/MultiSelect';
import Button from '../common/Button';

interface DiscountCodeFormProps {
    initialValues?: Partial<DiscountCodeSchema>;
    onSubmit: (data: DiscountCodeSchema) => void;
    isLoading?: boolean;
    submitLabel?: string;
}

const DiscountCodeForm: React.FC<DiscountCodeFormProps> = ({
    initialValues,
    onSubmit,
    isLoading = false,
    submitLabel = 'Kaydet',
}) => {
    const { data: publishers } = usePublishers();
    const { data: booksResponse } = useBooks({ page: 0, size: 1000 }); // Fetch all books for selection (simplified)
    const books = booksResponse?.content || [];

    const {
        register,
        handleSubmit,
        control,
        watch,
        formState: { errors },
    } = useForm<DiscountCodeSchema>({
        // Zod şemasının preprocess ettiği alanlar nedeniyle resolver tipini geniş tutuyoruz
        resolver: zodResolver(discountCodeSchema) as any,
        defaultValues: {
            isActive: true,
            discountType: DiscountType.PERCENTAGE,
            ...initialValues,
            // Ensure dates are formatted for datetime-local input
            validFrom: initialValues?.validFrom ? new Date(initialValues.validFrom).toISOString().slice(0, 16) : '',
            validUntil: initialValues?.validUntil ? new Date(initialValues.validUntil).toISOString().slice(0, 16) : '',
        },
    });

    const discountType = watch('discountType');

    const bookOptions = books.map(book => ({
        value: book.id.toString(),
        label: book.title,
    }));

    const publisherOptions = (publishers ?? []).map((pub) => ({
        value: pub.id.toString(),
        label: pub.name,
    }));

    const handleValidSubmit: SubmitHandler<DiscountCodeSchema> = (data) => {
        const hasPublisherScope = (data.applicablePublisherIds?.length ?? 0) > 0;
        const hasBookScope = (data.applicableBookIds?.length ?? 0) > 0;

        if (hasPublisherScope && hasBookScope) {
            alert('Yayınevi ve kitap kısıtlaması aynı anda seçilemez. Lütfen ya sadece yayınevi(leri) ya da sadece kitap(lar) seçin.');
            return;
        }

        onSubmit(data);
    };

    return (
        <form onSubmit={handleSubmit(handleValidSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>İndirim Kodu</label>
                    <input
                        {...register('code')}
                        placeholder="Örn: YAZ2024"
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    />
                    {errors.code && <span style={{ color: 'red', fontSize: '12px' }}>{errors.code.message}</span>}
                </div>

                <div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', height: '100%' }}>
                        <input type="checkbox" {...register('isActive')} />
                        Aktif
                    </label>
                </div>
            </div>

            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Açıklama</label>
                <textarea
                    {...register('description')}
                    rows={3}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
                {errors.description && <span style={{ color: 'red', fontSize: '12px' }}>{errors.description.message}</span>}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>İndirim Tipi</label>
                    <select
                        {...register('discountType')}
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    >
                        {Object.values(DiscountType).map((type) => (
                            <option key={type} value={type}>{type === 'PERCENTAGE' ? 'Yüzde (%)' : 'Sabit Tutar (TL)'}</option>
                        ))}
                    </select>
                    {errors.discountType && <span style={{ color: 'red', fontSize: '12px' }}>{errors.discountType.message}</span>}
                </div>

                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>İndirim Değeri ({discountType === 'PERCENTAGE' ? '%' : 'TL'})</label>
                    <input
                        type="number"
                        step="0.01"
                        {...register('discountValue', { valueAsNumber: true })}
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    />
                    {errors.discountValue && <span style={{ color: 'red', fontSize: '12px' }}>{errors.discountValue.message}</span>}
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Geçerlilik Başlangıç</label>
                    <input
                        type="datetime-local"
                        {...register('validFrom')}
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    />
                    {errors.validFrom && <span style={{ color: 'red', fontSize: '12px' }}>{errors.validFrom.message}</span>}
                </div>

                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Geçerlilik Bitiş</label>
                    <input
                        type="datetime-local"
                        {...register('validUntil')}
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    />
                    {errors.validUntil && <span style={{ color: 'red', fontSize: '12px' }}>{errors.validUntil.message}</span>}
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Kullanım Limiti</label>
                    <input
                        type="number"
                        {...register('usageLimit', { valueAsNumber: true })}
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    />
                    {errors.usageLimit && <span style={{ color: 'red', fontSize: '12px' }}>{errors.usageLimit.message}</span>}
                </div>

                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Kişi Başı Max Kullanım</label>
                    <input
                        type="number"
                        {...register('maxUsagePerUser', { valueAsNumber: true })}
                        placeholder="Opsiyonel"
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    />
                    {errors.maxUsagePerUser && <span style={{ color: 'red', fontSize: '12px' }}>{errors.maxUsagePerUser.message}</span>}
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Min Sepet Tutarı (TL)</label>
                    <input
                        type="number"
                        step="0.01"
                        {...register('minCartTotal', {
                            setValueAs: (value) => {
                                if (value === '' || value === null || typeof value === 'undefined') {
                                    return undefined;
                                }
                                const num = Number(value);
                                return Number.isNaN(num) ? undefined : num;
                            },
                        })}
                        placeholder="Opsiyonel"
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    />
                    {errors.minCartTotal && <span style={{ color: 'red', fontSize: '12px' }}>{errors.minCartTotal.message}</span>}
                </div>

                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Max Sepet Tutarı (TL)</label>
                    <input
                        type="number"
                        step="0.01"
                        {...register('maxCartTotal', {
                            setValueAs: (value) => {
                                if (value === '' || value === null || typeof value === 'undefined') {
                                    return undefined;
                                }
                                const num = Number(value);
                                return Number.isNaN(num) ? undefined : num;
                            },
                        })}
                        placeholder="Opsiyonel"
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    />
                    {errors.maxCartTotal && <span style={{ color: 'red', fontSize: '12px' }}>{errors.maxCartTotal.message}</span>}
                </div>
            </div>

            <hr style={{ border: 'none', borderTop: '1px solid #eee', margin: '8px 0' }} />
            <h4 style={{ margin: '0 0 16px 0' }}>Kısıtlamalar (Opsiyonel)</h4>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Geçerli Yayınevleri</label>
                    <Controller
                        name="applicablePublisherIds"
                        control={control}
                        render={({ field }) => (
                            <MultiSelect
                                options={publisherOptions}
                                value={field.value?.map(String) || []}
                                onChange={(vals) => field.onChange(vals.map(Number))}
                                placeholder="Yayınevi Seçiniz..."
                            />
                        )}
                    />
                </div>

                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Geçerli Kitaplar</label>
                    <Controller
                        name="applicableBookIds"
                        control={control}
                        render={({ field }) => (
                            <MultiSelect
                                options={bookOptions}
                                value={field.value?.map(String) || []}
                                onChange={(vals) => field.onChange(vals.map(Number))}
                                placeholder="Kitap Seçiniz..."
                            />
                        )}
                    />
                </div>
            </div>

            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Geçerli Kullanıcı Adları (virgülle ayırın)</label>
                <textarea
                    {...register('applicableUsernames' as const)}
                    placeholder="ör. ali, veli, ayse"
                    rows={2}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
                {/* applicableUsernames için özel hata tanımlamadık; schema dizi beklediği için parse aşamasında dönüştürme üst katmanda yapılabilir */}
            </div>

            <Button type="submit" variant="primary" size="large" disabled={isLoading} style={{ marginTop: '16px' }}>
                {isLoading ? 'Kaydediliyor...' : submitLabel}
            </Button>
        </form>
    );
};

export default DiscountCodeForm;
