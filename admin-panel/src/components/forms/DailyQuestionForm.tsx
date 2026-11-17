import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import Button from '../common/Button';
import { zodResolver } from '@hookform/resolvers/zod';
import { dailyQuestionSchema, updateDailyQuestionSchema, type DailyQuestionSchema } from '../../validations/dailyQuestion.schema';
import { OptionLetter } from '../../types/enums';
import { AuthenticatedImage } from '../common/AuthenticatedImage';

interface DailyQuestionFormProps {
    initialValues?: Partial<DailyQuestionSchema> & { id?: number; imageUrl?: string };
    onSubmit: (data: any) => void;
    isLoading?: boolean;
    submitLabel?: string;
    isEditMode?: boolean;
}

const DailyQuestionForm: React.FC<DailyQuestionFormProps> = ({
    initialValues,
    onSubmit,
    isLoading = false,
    submitLabel = 'Kaydet',
    isEditMode = false,
}) => {
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const initialEntityId = initialValues?.id;

    const schema = isEditMode ? updateDailyQuestionSchema : dailyQuestionSchema;

    const {
        register,
        handleSubmit,
        setValue,
        watch,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(schema) as any,
        defaultValues: {
            answerNumber: 5,
            active: true,
            ...initialValues,
        },
    });

    const answerNumber = watch('answerNumber');
    const options = Object.values(OptionLetter).slice(0, answerNumber || 5);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setValue('image', file);
            const objectUrl = URL.createObjectURL(file);
            setPreviewUrl(objectUrl);
        }
    };

    // Cleanup object URL
    useEffect(() => {
        return () => {
            if (previewUrl && previewUrl.startsWith('blob:')) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    return (
        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Görüntüleme Tarihi</label>
                    <input
                        type="date"
                        {...register('displayDate')}
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    />
                    {errors.displayDate && <span style={{ color: 'red', fontSize: '12px' }}>{errors.displayDate.message as string}</span>}
                </div>

                <div>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', height: '100%' }}>
                        <input type="checkbox" {...register('active')} />
                        Aktif
                    </label>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Başlangıç Saati</label>
                    <input
                        type="time"
                        {...register('startTime')}
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    />
                    {errors.startTime && <span style={{ color: 'red', fontSize: '12px' }}>{errors.startTime.message as string}</span>}
                </div>

                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Bitiş Saati</label>
                    <input
                        type="time"
                        {...register('endTime')}
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    />
                    {errors.endTime && <span style={{ color: 'red', fontSize: '12px' }}>{errors.endTime.message as string}</span>}
                </div>
            </div>

            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Soru Görseli</label>
                <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                />
                {errors.image && <span style={{ color: 'red', fontSize: '12px' }}>{errors.image.message as string}</span>}

                {previewUrl ? (
                    <div style={{ marginTop: '8px' }}>
                        <AuthenticatedImage
                            src={previewUrl}
                            alt="Soru Önizleme"
                            style={{ maxHeight: '200px', objectFit: 'contain', border: '1px solid #eee' }}
                        />
                    </div>
                ) : initialEntityId ? (
                    <div style={{ marginTop: '8px' }}>
                        <AuthenticatedImage
                            entityType="daily-question"
                            entityId={initialEntityId}
                            alt="Mevcut Görsel"
                            style={{ maxHeight: '200px', objectFit: 'contain', border: '1px solid #eee' }}
                        />
                    </div>
                ) : null}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Cevap Sayısı</label>
                    <input
                        type="number"
                        min={2}
                        max={10}
                        {...register('answerNumber', { valueAsNumber: true })}
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    />
                    {errors.answerNumber && <span style={{ color: 'red', fontSize: '12px' }}>{errors.answerNumber.message as string}</span>}
                </div>

                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Doğru Cevap</label>
                    <select
                        {...register('correctAnswer')}
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    >
                        <option value="">Seçiniz</option>
                        {options.map((opt) => (
                            <option key={opt} value={opt}>{opt}</option>
                        ))}
                    </select>
                    {errors.correctAnswer && <span style={{ color: 'red', fontSize: '12px' }}>{errors.correctAnswer.message as string}</span>}
                </div>
            </div>

            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Video Çözüm URL (Opsiyonel)</label>
                <input
                    {...register('videoUrl')}
                    placeholder="https://..."
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
                {errors.videoUrl && <span style={{ color: 'red', fontSize: '12px' }}>{errors.videoUrl.message as string}</span>}
            </div>

            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Açıklama / Çözüm Metni (Opsiyonel)</label>
                <textarea
                    {...register('explanation')}
                    rows={4}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
            </div>

            <Button type="submit" variant="primary" size="large" disabled={isLoading} style={{ marginTop: '16px' }}>
                {isLoading ? 'Kaydediliyor...' : submitLabel}
            </Button>
        </form>
    );
};

export default DailyQuestionForm;
