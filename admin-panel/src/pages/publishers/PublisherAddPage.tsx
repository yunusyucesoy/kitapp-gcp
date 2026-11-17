import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreatePublisher } from '../../hooks/usePublishers';
import PublisherForm from '../../components/forms/PublisherForm';
import Button from '../../components/common/Button';
import { type PublisherSchema } from '../../validations/publisher.schema';

const PublisherAddPage: React.FC = () => {
    const navigate = useNavigate();
    const createMutation = useCreatePublisher();

    const handleSubmit = async (data: PublisherSchema) => {
        try {
            await createMutation.mutateAsync(data);
            navigate('/publishers');
        } catch (error) {
            console.error('Create failed', error);
            alert('Yayınevi oluşturulurken bir hata oluştu.');
        }
    };

    return (
        <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', gap: '16px' }}>
                <Button variant="ghost" size="small" onClick={() => navigate('/publishers')} type="button">← Geri</Button>
                <h2>Yeni Yayınevi Ekle</h2>
            </div>

            <div style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <PublisherForm
                    onSubmit={handleSubmit}
                    isLoading={createMutation.isPending}
                />
            </div>
        </div>
    );
};

export default PublisherAddPage;
