import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { publisherSchema, type PublisherSchema } from '../../validations/publisher.schema';
import Button from '../common/Button';

interface PublisherFormProps {
    initialValues?: Partial<PublisherSchema>;
    onSubmit: (data: PublisherSchema) => void;
    isLoading?: boolean;
    submitLabel?: string;
}

const PublisherForm: React.FC<PublisherFormProps> = ({
    initialValues,
    onSubmit,
    isLoading = false,
    submitLabel = 'Kaydet',
}) => {
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<PublisherSchema>({
        resolver: zodResolver(publisherSchema),
        defaultValues: initialValues,
    });

    return (
        <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Yayınevi Adı</label>
                <input
                    {...register('name')}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
                {errors.name && <span style={{ color: 'red', fontSize: '12px' }}>{errors.name.message}</span>}
            </div>

            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Açıklama (Opsiyonel)</label>
                <textarea
                    {...register('description')}
                    rows={4}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
                {errors.description && <span style={{ color: 'red', fontSize: '12px' }}>{errors.description.message}</span>}
            </div>

            <Button
                type="submit"
                variant="primary"
                size="large"
                disabled={isLoading}
                style={{ marginTop: '16px' }}
            >
                {isLoading ? 'Kaydediliyor...' : submitLabel}
            </Button>
        </form>
    );
};

export default PublisherForm;
