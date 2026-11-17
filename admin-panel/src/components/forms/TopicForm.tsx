import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { topicSchema, type TopicSchema } from '../../validations/topic.schema';
import Button from '../common/Button';

interface TopicFormProps {
    initialValues?: Partial<TopicSchema>;
    onSubmit: (data: TopicSchema) => void;
    isLoading?: boolean;
    submitLabel?: string;
}

const TopicForm: React.FC<TopicFormProps> = ({
    initialValues,
    onSubmit,
    isLoading = false,
    submitLabel = 'Kaydet',
}) => {
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<TopicSchema>({
        resolver: zodResolver(topicSchema) as any,
        defaultValues: initialValues,
    });

    return (
        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Konu Başlığı</label>
                <input
                    {...register('title')}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
                {errors.title && <span style={{ color: 'red', fontSize: '12px' }}>{errors.title.message}</span>}
            </div>

            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Sıra Numarası <span style={{ color: '#999', fontSize: '12px', fontWeight: 'normal' }}>(Opsiyonel)</span></label>
                <input
                    type="number"
                    {...register('sequenceNumber')}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
                {errors.sequenceNumber && <span style={{ color: 'red', fontSize: '12px' }}>{errors.sequenceNumber.message}</span>}
            </div>

            <Button type="submit" variant="primary" size="large" disabled={isLoading} style={{ marginTop: '16px' }}>
                {isLoading ? 'Kaydediliyor...' : submitLabel}
            </Button>
        </form>
    );
};

export default TopicForm;
