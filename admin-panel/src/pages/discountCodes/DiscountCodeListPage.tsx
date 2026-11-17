import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDiscountCodes, useDeleteDiscountCode } from '../../hooks/useDiscountCodes';
import { DiscountType } from '../../types/enums';
import DiscountCodeUsageModal from '../../components/discountCodes/DiscountCodeUsageModal';
import Button from '../../components/common/Button';

const DiscountCodeListPage: React.FC = () => {
    const navigate = useNavigate();
    const [page, setPage] = useState(0);
    const pageSize = 20;

    const { data, isLoading } = useDiscountCodes(page, pageSize);
    const deleteMutation = useDeleteDiscountCode();
    const [usageModalCode, setUsageModalCode] = useState<{ id: number; code: string } | null>(null);

    const handleDelete = async (id: number) => {
        if (window.confirm('Bu indirim kodunu silmek istediğinize emin misiniz?')) {
            try {
                await deleteMutation.mutateAsync(id);
            } catch (error) {
                console.error('Delete failed', error);
                alert('Silme işlemi başarısız oldu.');
            }
        }
    };

    if (isLoading) return <div>Yükleniyor...</div>;

    return (
        <div style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2>İndirim Kodları</h2>
                <Button variant="primary" size="medium" onClick={() => navigate('/discounts/add')}>
                    Yeni Kod Ekle
                </Button>
            </div>

            <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }}>
                    <thead>
                        <tr style={{ backgroundColor: '#f5f5f5', textAlign: 'left' }}>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Kod</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Tip</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Değer</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Kullanım</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Son Geçerlilik</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Durum</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>İşlemler</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data?.content.map((code) => (
                            <tr key={code.id} style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '12px', fontWeight: 'bold' }}>{code.code}</td>
                                <td style={{ padding: '12px' }}>
                                    {code.discountType === DiscountType.PERCENTAGE ? 'Yüzde' : 'Sabit Tutar'}
                                </td>
                                <td style={{ padding: '12px' }}>
                                    {code.discountType === DiscountType.PERCENTAGE ? `%${code.discountValue}` : `${code.discountValue} TL`}
                                </td>
                                <td style={{ padding: '12px' }}>
                                    {code.usedCount} / {code.usageLimit}
                                </td>
                                <td style={{ padding: '12px' }}>
                                    {new Date(code.validUntil).toLocaleDateString()}
                                </td>
                                <td style={{ padding: '12px' }}>
                                    <span style={{
                                        padding: '4px 8px',
                                        borderRadius: '4px',
                                        backgroundColor: code.isActive ? '#e8f5e9' : '#ffebee',
                                        color: code.isActive ? '#2e7d32' : '#c62828',
                                        fontSize: '12px'
                                    }}>
                                        {code.isActive ? 'Aktif' : 'Pasif'}
                                    </span>
                                </td>
                                <td style={{ padding: '12px' }}>
                                    <Button variant="secondary" size="small" onClick={() => navigate(`/discounts/edit/${code.id}`)} style={{ marginRight: '8px' }}>Düzenle</Button>
                                    <Button variant="secondary" size="small" onClick={() => setUsageModalCode({ id: code.id, code: code.code })} style={{ marginRight: '8px' }}>Kullanımlar</Button>
                                    <Button variant="danger" size="small" onClick={() => handleDelete(code.id)}>Sil</Button>
                                </td>
                            </tr>
                        ))}
                        {data?.content.length === 0 && (
                            <tr>
                                <td colSpan={7} style={{ padding: '24px', textAlign: 'center', color: '#666' }}>
                                    Henüz indirim kodu eklenmemiş.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {data && data.totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '20px', gap: '8px' }}>
                    <Button variant="secondary" size="medium" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Önceki</Button>
                    <span style={{ padding: '8px' }}>Sayfa {page + 1} / {data.totalPages}</span>
                    <Button variant="secondary" size="medium" disabled={page === data.totalPages - 1} onClick={() => setPage(p => p + 1)}>Sonraki</Button>
                </div>
            )}

            {usageModalCode && (
                <DiscountCodeUsageModal
                    codeId={usageModalCode.id}
                    code={usageModalCode.code}
                    isOpen={!!usageModalCode}
                    onClose={() => setUsageModalCode(null)}
                />
            )}
        </div>
    );
};

export default DiscountCodeListPage;
