import React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { questionSchema, updateQuestionSchema, type UpdateQuestionSchema } from '../../validations/question.schema';
import { OptionLetter } from '../../types/enums';
import { ImagePreview } from '../common/ImagePreview';
import { AuthenticatedImage } from '../common/AuthenticatedImage';
import Button from '../common/Button';

interface QuestionFormProps {
    initialValues?: Partial<UpdateQuestionSchema> & { id?: number; imageUrl?: string };
    onSubmit: (data: any) => void; // data is QuestionSchema or UpdateQuestionSchema
    isLoading?: boolean;
    submitLabel?: string;
    isEditMode?: boolean;
}

const QuestionForm: React.FC<QuestionFormProps> = ({
    initialValues,
    onSubmit,
    isLoading = false,
    submitLabel = 'Kaydet',
    isEditMode = false,
}) => {
    const schema = isEditMode ? updateQuestionSchema : questionSchema;
    const {
        register,
        handleSubmit,
        control,
        watch,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(schema) as any,
        defaultValues: {
            answerNumber: 5,
            ...initialValues,
        },
    });

    const selectedFile = watch('image');
    const answerNumber = watch('answerNumber');

    // Generate options based on answerNumber
    const options = Object.values(OptionLetter).slice(0, answerNumber || 5);

    return (
        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Image Upload */}
            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Soru Görseli</label>
                <Controller
                    name="image"
                    control={control}
                    render={({ field: { onChange, value, ...field } }) => (
                        <input
                            {...field}
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                onChange(file);
                            }}
                            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                        />
                    )}
                />
                {errors.image && <span style={{ color: 'red', fontSize: '12px' }}>{errors.image.message as string}</span>}

                <div style={{ marginTop: '8px', border: '1px solid #eee', padding: '8px', borderRadius: '4px', textAlign: 'center' }}>
                    {selectedFile ? (
                        <ImagePreview file={selectedFile as File} alt="Önizleme" style={{ maxHeight: '200px', maxWidth: '100%' }} />
                    ) : initialValues?.id ? (
                        <AuthenticatedImage
                            entityType="question"
                            entityId={initialValues.id}
                            alt="Mevcut Görsel"
                            style={{ maxHeight: '200px', maxWidth: '100%' }}
                        />
                    ) : (
                        <div style={{ color: '#999' }}>Görsel Seçilmedi</div>
                    )}
                </div>
            </div>

            {/* Answer Number */}
            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Cevap Sayısı (2-10)</label>
                <input
                    type="number"
                    {...register('answerNumber', { valueAsNumber: true })}
                    min={2}
                    max={10}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
                {errors.answerNumber && <span style={{ color: 'red', fontSize: '12px' }}>{errors.answerNumber.message as string}</span>}
            </div>

            {/* Correct Answer */}
            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Doğru Cevap</label>
                <select
                    {...register('correctAnswer')}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                >
                    <option value="">Seçiniz...</option>
                    {options.map((opt) => (
                        <option key={opt} value={opt}>{opt}</option>
                    ))}
                </select>
                {errors.correctAnswer && <span style={{ color: 'red', fontSize: '12px' }}>{errors.correctAnswer.message as string}</span>}
            </div>

            {/* Sequence Number */}
            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Sıra Numarası <span style={{ color: '#999', fontSize: '12px', fontWeight: 'normal' }}>(Opsiyonel)</span></label>
                <input
                    type="number"
                    {...register('sequenceNumber')}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
                {errors.sequenceNumber && <span style={{ color: 'red', fontSize: '12px' }}>{errors.sequenceNumber.message as string}</span>}
            </div>

            {/* Video URL */}
            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Video Çözüm URL <span style={{ color: '#999', fontSize: '12px', fontWeight: 'normal' }}>(Opsiyonel)</span></label>
                <input
                    {...register('videoUrl')}
                    placeholder="https://..."
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
                {errors.videoUrl && <span style={{ color: 'red', fontSize: '12px' }}>{errors.videoUrl.message as string}</span>}
            </div>

            <Button type="submit" variant="primary" size="large" disabled={isLoading} style={{ marginTop: '16px' }}>
                {isLoading ? 'Kaydediliyor...' : submitLabel}
            </Button>
        </form>
    );
};

export default QuestionForm;
