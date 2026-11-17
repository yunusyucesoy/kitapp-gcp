import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useBooks } from '../../hooks/useBooks';
import { AuthenticatedImage } from '../../components/common/AuthenticatedImage';
import Button from '../../components/common/Button';

const AccessCodeManagementPage: React.FC = () => {
    const navigate = useNavigate();
    const [page, setPage] = useState(0);
    const pageSize = 20;

    const { data, isLoading } = useBooks({ page, size: pageSize });

    if (isLoading) return <div>Yükleniyor...</div>;

    return (
        <div style={{ padding: '20px' }}>
            <div style={{ marginBottom: '20px' }}>
                <h2>Erişim Kodu Yönetimi</h2>
                <p style={{ color: '#666' }}>Erişim kodu eklemek istediğiniz kitabı seçiniz.</p>
            </div>

            <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }}>
                    <thead>
                        <tr style={{ backgroundColor: '#f5f5f5', textAlign: 'left' }}>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Kapak</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Kitap Adı</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Yayınevi</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>İşlemler</th>
                        </tr>
                    </thead>
                    <tbody>
                        {data?.content.map((book) => (
                            <tr key={book.id} style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '12px' }}>
                                    <AuthenticatedImage
                                        entityType="book-cover"
                                        entityId={book.id}
                                        alt={book.title}
                                        style={{ height: '50px', objectFit: 'contain' }}
                                    />
                                </td>
                                <td style={{ padding: '12px', fontWeight: 'bold' }}>{book.title}</td>
                                <td style={{ padding: '12px' }}>{book.publisher}</td>
                                <td style={{ padding: '12px' }}>
                                    <Button variant="primary" size="small" onClick={() => navigate(`/books/${book.id}/access-codes`)}>
                                        Kod Ekle / Yönet
                                    </Button>
                                </td>
                            </tr>
                        ))}
                        {data?.content.length === 0 && (
                            <tr>
                                <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: '#666' }}>
                                    Kitap bulunamadı.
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
        </div>
    );
};

export default AccessCodeManagementPage;
