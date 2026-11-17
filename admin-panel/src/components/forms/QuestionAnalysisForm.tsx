import React from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { analysisSchema, type AnalysisSchema } from '../../validations/question.schema';
import Button from '../common/Button';

interface QuestionAnalysisFormProps {
    initialValues?: Partial<AnalysisSchema>;
    onSubmit: (data: AnalysisSchema) => void;
    isLoading?: boolean;
}

const QuestionAnalysisForm: React.FC<QuestionAnalysisFormProps> = ({
    initialValues,
    onSubmit,
    isLoading = false,
}) => {
    const {
        register,
        control,
        handleSubmit,
        formState: { errors },
    } = useForm<AnalysisSchema>({
        resolver: zodResolver(analysisSchema) as any,
        defaultValues: initialValues,
    });

    const { fields, append, remove } = useFieldArray({
        control,
        name: "hints",
    } as any);

    return (
        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

            {/* Explanation */}
            <div>
                <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>Detaylı Çözüm / Açıklama</label>
                <textarea
                    {...register('explanation')}
                    rows={6}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd', resize: 'vertical' }}
                    placeholder="Sorunun detaylı çözümünü buraya yazınız..."
                />
                {errors.explanation && <span style={{ color: 'red', fontSize: '12px' }}>{errors.explanation.message}</span>}
            </div>

            {/* Hints */}
            <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <label style={{ fontWeight: 'bold' }}>
                        İpuçları <span style={{ color: '#999', fontWeight: 'normal', fontSize: '12px' }}>({fields.length}/5)</span>
                    </label>
                    <Button
                        type="button"
                        variant="secondary"
                        size="small"
                        onClick={() => append("")}
                        disabled={fields.length >= 5}
                    >
                        + İpucu Ekle
                    </Button>
                </div>

                {fields.length === 0 && (
                    <div style={{ color: '#999', fontStyle: 'italic', padding: '8px', border: '1px dashed #ddd', borderRadius: '4px' }}>
                        Henüz ipucu eklenmemiş.
                    </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {fields.map((field, index) => (
                        <div key={field.id} style={{ display: 'flex', gap: '8px' }}>
                            <input
                                {...register(`hints.${index}` as const)}
                                style={{ flex: 1, padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                                placeholder={`${index + 1}. İpucu`}
                            />
                            <Button type="button" variant="danger" size="small" onClick={() => remove(index)}>Sil</Button>
                        </div>
                    ))}
                </div>
                {errors.hints && <span style={{ color: 'red', fontSize: '12px' }}>{errors.hints.message}</span>}
            </div>

            <Button type="submit" variant="primary" size="large" disabled={isLoading} style={{ marginTop: '8px' }}>
                {isLoading ? 'Kaydediliyor...' : 'Analizi Kaydet'}
            </Button>
        </form>
    );
};

export default QuestionAnalysisForm;
