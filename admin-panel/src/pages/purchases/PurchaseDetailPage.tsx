import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAdminPurchaseDetail } from '../../hooks/usePurchases';
import { AuthenticatedImage } from '../../components/common/AuthenticatedImage';

const PurchaseDetailPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const purchaseId = id ? Number(id) : null;

    const { data, isLoading, isError } = useAdminPurchaseDetail(purchaseId);

    if (!purchaseId) {
        return <div style={{ padding: '20px', color: 'red' }}>Geçersiz satın alma ID.</div>;
    }

    if (isLoading) {
        return <div style={{ padding: '20px' }}>Yükleniyor...</div>;
    }

    if (isError) {
        return <div style={{ padding: '20px', color: 'red' }}>Satın alma detayı yüklenirken bir hata oluştu.</div>;
    }

    if (!data) {
        return <div style={{ padding: '20px' }}>Satın alma bulunamadı.</div>;
    }

    const purchase = data;

    return (
        <div style={{ padding: '20px' }}>
            <div style={{ marginBottom: '16px' }}>
                <Link to="/purchases" style={{ textDecoration: 'none', color: '#1976d2' }}>
                    &larr; Satın Alma Listesine Dön
                </Link>
            </div>

            <h2>Satın Alma Detayı #{purchase.id}</h2>

            {/* Summary */}
            <div
                style={{
                    marginTop: '16px',
                    marginBottom: '20px',
                    padding: '16px',
                    backgroundColor: '#fff',
                    borderRadius: '8px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '12px',
                }}
            >
                <SummaryField label="Kullanıcı" value={purchase.userUsername ? `${purchase.userName} (@${purchase.userUsername})` : purchase.userName} />
                <SummaryField
                    label="Tarih"
                    value={purchase.purchaseDate ? new Date(purchase.purchaseDate).toLocaleString('tr-TR') : '-'}
                />
                <SummaryField label="Durum" value={purchase.status} />
                <SummaryField label="Ödeme Yöntemi" value={purchase.paymentMethod} />
                <SummaryField label="Transaction ID" value={purchase.transactionId} />
                <SummaryField label="İndirim Kodu" value={purchase.discountCode ?? '-'} />
                <SummaryField label="Toplam Tutar" value={`${Number(purchase.totalPrice).toFixed(2)} TL`} />
                <SummaryField label="Toplam İndirim" value={`${Number(purchase.totalDiscount).toFixed(2)} TL`} />
                <SummaryField label="Ödenen Tutar" value={`${Number(purchase.finalPrice).toFixed(2)} TL`} />
                <SummaryField label="Kitap Adedi" value={purchase.itemCount} />
                {purchase.infoMessage && <SummaryField label="Bilgi" value={purchase.infoMessage} />}
            </div>

            {/* Items */}
            <h3>Satın Alınan Kitaplar</h3>
            <div style={{ overflowX: 'auto', marginTop: '8px' }}>
                <table
                    style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        backgroundColor: '#fff',
                        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                    }}
                >
                    <thead>
                        <tr style={{ backgroundColor: '#f5f5f5', textAlign: 'left' }}>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Kitap</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Yayınevi</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Fiyat</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>İndirim</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Net Fiyat</th>
                        </tr>
                    </thead>
                    <tbody>
                        {purchase.items.map((item) => (
                            <tr key={item.id} style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <AuthenticatedImage
                                        entityType="book-cover"
                                        entityId={item.bookId}
                                        alt={item.bookTitle}
                                        style={{ width: '40px', height: '60px', objectFit: 'cover', borderRadius: '4px' }}
                                    />
                                    <span>{item.bookTitle}</span>
                                </td>
                                <td style={{ padding: '12px' }}>{item.bookPublisher ?? '-'}</td>
                                <td style={{ padding: '12px' }}>{Number(item.price).toFixed(2)} TL</td>
                                <td style={{ padding: '12px' }}>{Number(item.discountAmount).toFixed(2)} TL</td>
                                <td style={{ padding: '12px' }}>{Number(item.finalPrice).toFixed(2)} TL</td>
                            </tr>
                        ))}
                        {purchase.items.length === 0 && (
                            <tr>
                                <td colSpan={5} style={{ padding: '24px', textAlign: 'center', color: '#666' }}>
                                    Bu satın almaya ait kitap bulunamadı.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

const SummaryField: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
    <div>
        <div style={{ fontSize: '12px', color: '#777', marginBottom: '4px' }}>{label}</div>
        <div style={{ fontWeight: 500 }}>{value}</div>
    </div>
);

export default PurchaseDetailPage;

