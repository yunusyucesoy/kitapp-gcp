import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreateDiscountCode } from '../../hooks/useDiscountCodes';
import DiscountCodeForm from '../../components/forms/DiscountCodeForm';
import Button from '../../components/common/Button';
import { type DiscountCodeSchema } from '../../validations/discountCode.schema';

const DiscountCodeAddPage: React.FC = () => {
    const navigate = useNavigate();
    const createMutation = useCreateDiscountCode();

    const handleSubmit = async (data: DiscountCodeSchema) => {
        try {
            // Format dates to ISO string with timezone for backend
            const formattedData = {
                ...data,
                validFrom: new Date(data.validFrom).toISOString(),
                validUntil: new Date(data.validUntil).toISOString(),
            };

            await createMutation.mutateAsync(formattedData);
            navigate('/discounts');
        } catch (error) {
            console.error('Create failed', error);
            alert('İndirim kodu oluşturulurken bir hata oluştu.');
        }
    };

    return (
        <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', gap: '16px' }}>
                <Button variant="ghost" size="small" onClick={() => navigate('/discounts')} type="button">← Geri</Button>
                <h2>Yeni İndirim Kodu Ekle</h2>
            </div>

            <div style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <DiscountCodeForm
                    onSubmit={handleSubmit}
                    isLoading={createMutation.isPending}
                />
            </div>
        </div>
    );
};

export default DiscountCodeAddPage;
