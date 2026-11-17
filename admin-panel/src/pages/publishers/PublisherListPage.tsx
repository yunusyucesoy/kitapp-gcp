import React from 'react';
import { useNavigate } from 'react-router-dom';
import { usePublishers, useDeletePublisher } from '../../hooks/usePublishers';
import Button from '../../components/common/Button';

const PublisherListPage: React.FC = () => {
    const navigate = useNavigate();
    const { data: publishers, isLoading } = usePublishers();
    const deleteMutation = useDeletePublisher();

    const handleDelete = async (id: number, bookCount: number) => {
        if (bookCount > 0) {
            alert(`Bu yayınevine ait ${bookCount} kitap bulunmaktadır. Önce kitapları silmelisiniz veya başka bir yayınevine aktarmalısınız.`);
            return;
        }

        if (window.confirm('Bu yayınevini silmek istediğinize emin misiniz?')) {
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
                <h2>Yayınevleri</h2>
                <Button variant="primary" size="medium" onClick={() => navigate('/publishers/add')}>
                    Yeni Yayınevi Ekle
                </Button>
            </div>

            <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }}>
                    <thead>
                        <tr style={{ backgroundColor: '#f5f5f5', textAlign: 'left' }}>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Ad</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Açıklama</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Kitap Sayısı</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>İşlemler</th>
                        </tr>
                    </thead>
                    <tbody>
                        {publishers?.map((publisher) => (
                            <tr key={publisher.id} style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '12px', fontWeight: 'bold' }}>{publisher.name}</td>
                                <td style={{ padding: '12px', maxWidth: '300px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {publisher.description}
                                </td>
                                <td style={{ padding: '12px' }}>{publisher.bookCount}</td>
                                <td style={{ padding: '12px' }}>
                                    <Button variant="secondary" size="small" onClick={() => navigate(`/publishers/edit/${publisher.id}`)} style={{ marginRight: '8px' }}>
                                        Düzenle
                                    </Button>
                                    <Button variant="danger" size="small" onClick={() => handleDelete(publisher.id, publisher.bookCount)}>
                                        Sil
                                    </Button>
                                </td>
                            </tr>
                        ))}
                        {publishers?.length === 0 && (
                            <tr>
                                <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: '#666' }}>
                                    Henüz yayınevi eklenmemiş.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default PublisherListPage;
