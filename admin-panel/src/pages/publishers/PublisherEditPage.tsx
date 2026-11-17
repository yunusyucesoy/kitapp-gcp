import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { usePublisher, useUpdatePublisher } from '../../hooks/usePublishers';
import PublisherForm from '../../components/forms/PublisherForm';
import Button from '../../components/common/Button';
import { type PublisherSchema } from '../../validations/publisher.schema';

const PublisherEditPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { data: publisher, isLoading } = usePublisher(Number(id));
    const updateMutation = useUpdatePublisher();

    const handleSubmit = async (data: PublisherSchema) => {
        try {
            await updateMutation.mutateAsync({ id: Number(id), data });
            navigate('/publishers');
        } catch (error) {
            console.error('Update failed', error);
            alert('Güncelleme sırasında bir hata oluştu.');
        }
    };

    if (isLoading) return <div>Yükleniyor...</div>;
    if (!publisher) return <div>Yayınevi bulunamadı.</div>;

    return (
        <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', gap: '16px' }}>
                <Button variant="ghost" size="small" onClick={() => navigate('/publishers')} type="button">← Geri</Button>
                <h2>Yayınevini Düzenle</h2>
            </div>

            <div style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <PublisherForm
                    initialValues={{
                        name: publisher.name,
                        description: publisher.description || undefined,
                    }}
                    onSubmit={handleSubmit}
                    isLoading={updateMutation.isPending}
                    submitLabel="Güncelle"
                />
            </div>
        </div>
    );
};

export default PublisherEditPage;
