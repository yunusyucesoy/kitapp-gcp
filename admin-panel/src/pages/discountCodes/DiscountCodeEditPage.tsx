import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDiscountCode, useUpdateDiscountCode } from '../../hooks/useDiscountCodes';
import DiscountCodeForm from '../../components/forms/DiscountCodeForm';
import Button from '../../components/common/Button';
import { type DiscountCodeSchema } from '../../validations/discountCode.schema';

const DiscountCodeEditPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { data: discountCode, isLoading } = useDiscountCode(Number(id));
    const updateMutation = useUpdateDiscountCode();

    const handleSubmit = async (data: DiscountCodeSchema) => {
        try {
            const formattedData = {
                ...data,
                validFrom: new Date(data.validFrom).toISOString(),
                validUntil: new Date(data.validUntil).toISOString(),
            };

            await updateMutation.mutateAsync({ id: Number(id), data: formattedData });
            navigate('/discounts');
        } catch (error) {
            console.error('Update failed', error);
            alert('Güncelleme sırasında bir hata oluştu.');
        }
    };

    if (isLoading) return <div>Yükleniyor...</div>;
    if (!discountCode) return <div>İndirim kodu bulunamadı.</div>;

    return (
        <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', gap: '16px' }}>
                <Button variant="ghost" size="small" onClick={() => navigate('/discounts')} type="button">← Geri</Button>
                <h2>İndirim Kodunu Düzenle</h2>
            </div>

            <div style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <DiscountCodeForm
                    initialValues={{
                        ...discountCode,
                        // Ensure optional fields are undefined if null
                        minCartTotal: discountCode.minCartTotal ?? undefined,
                        maxCartTotal: discountCode.maxCartTotal ?? undefined,
                        maxUsagePerUser: discountCode.maxUsagePerUser ?? undefined,
                        applicablePublisherIds: discountCode.applicablePublishers?.map((p) => p.id) ?? [],
                        applicableBookIds: discountCode.applicableBooks?.map((b) => b.id) ?? [],
                        applicableUsernames: discountCode.applicableUsernames ?? [],
                    }}
                    onSubmit={handleSubmit}
                    isLoading={updateMutation.isPending}
                    submitLabel="Güncelle"
                />
            </div>
        </div>
    );
};

export default DiscountCodeEditPage;
