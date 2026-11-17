import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { booksApi } from '../../api/books.api';
import { useBookCodesByBook, useAddBookCodes, useDeleteBookCode, useUpdateBookCode } from '../../hooks/useBookCodes';
import Button from '../../components/common/Button';

const BookAccessCodesPage: React.FC = () => {
    const { bookId } = useParams<{ bookId: string }>();
    const navigate = useNavigate();
    const [codesInput, setCodesInput] = useState('');
    const [resultMessage, setResultMessage] = useState<string | null>(null);
    const [editingCode, setEditingCode] = useState<{ id: number; code: string } | null>(null);

    const { data: book, isLoading: isBookLoading } = useQuery({
        queryKey: ['book', bookId],
        queryFn: () => booksApi.getBook(Number(bookId)),
        enabled: !!bookId,
    });

    const { data: codes, isLoading: isCodesLoading } = useBookCodesByBook(Number(bookId));
    const addCodesMutation = useAddBookCodes();
    const deleteMutation = useDeleteBookCode();
    const updateMutation = useUpdateBookCode();

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const codeList = codesInput
            .split(/[\n,]/)
            .map(c => c.trim())
            .filter(c => c.length > 0);

        if (codeList.length === 0) {
            alert('Lütfen en az bir kod giriniz.');
            return;
        }

        addCodesMutation.mutate(
            { bookId: Number(bookId), codes: codeList },
            {
                onSuccess: (response) => {
                    setResultMessage(response.message);
                    setCodesInput('');
                },
                onError: () => {
                    setResultMessage('Kod ekleme işlemi başarısız oldu.');
                }
            }
        );
    };

    const handleDelete = async (codeId: number) => {
        if (window.confirm('Bu kodu silmek istediğinize emin misiniz?')) {
            deleteMutation.mutate({ codeId, bookId: Number(bookId) });
        }
    };

    const handleUpdate = async () => {
        if (!editingCode) return;
        updateMutation.mutate(
            { codeId: editingCode.id, data: { code: editingCode.code } },
            {
                onSuccess: () => {
                    setEditingCode(null);
                }
            }
        );
    };

    if (isBookLoading) return <div>Yükleniyor...</div>;
    if (!book) return <div>Kitap bulunamadı.</div>;

    return (
        <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', gap: '16px' }}>
                <Button type="button" variant="ghost" size="small" onClick={() => navigate('/access-codes')}>← Geri</Button>
                <h2>Erişim Kodları: {book.title}</h2>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '20px' }}>
                {/* Sol Taraf: Kod Ekleme */}
                <div style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', height: 'fit-content' }}>
                    <h3 style={{ marginTop: 0 }}>Toplu Kod Ekle</h3>
                    <p style={{ marginBottom: '16px', color: '#666', fontSize: '14px' }}>
                        Her satıra bir kod veya virgülle ayırarak yazınız.
                    </p>

                    <form onSubmit={handleSubmit}>
                        <textarea
                            value={codesInput}
                            onChange={(e) => setCodesInput(e.target.value)}
                            rows={10}
                            placeholder="CODE1&#10;CODE2&#10;CODE3, CODE4"
                            style={{ width: '100%', padding: '12px', borderRadius: '4px', border: '1px solid #ddd', fontFamily: 'monospace' }}
                        />

                        {resultMessage && (
                            <div style={{
                                marginTop: '16px',
                                padding: '12px',
                                borderRadius: '4px',
                                backgroundColor: resultMessage.includes('başarıyla') ? '#e8f5e9' : '#ffebee',
                                color: resultMessage.includes('başarıyla') ? '#2e7d32' : '#c62828',
                                fontSize: '14px'
                            }}>
                                {resultMessage}
                            </div>
                        )}

                        <Button type="submit" variant="primary" size="large" fullWidth disabled={addCodesMutation.isPending} style={{ marginTop: '16px' }}>
                            {addCodesMutation.isPending ? 'Ekleniyor...' : 'Kodları Ekle'}
                        </Button>
                    </form>
                </div>

                {/* Sağ Taraf: Kod Listesi */}
                <div style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                    <h3 style={{ marginTop: 0, marginBottom: '20px' }}>Mevcut Kodlar ({codes?.length || 0})</h3>

                    {isCodesLoading ? (
                        <div>Kodlar yükleniyor...</div>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ borderBottom: '2px solid #eee', textAlign: 'left' }}>
                                        <th style={{ padding: '8px' }}>Kod</th>
                                        <th style={{ padding: '8px' }}>Durum</th>
                                        <th style={{ padding: '8px' }}>Kullanan</th>
                                        <th style={{ padding: '8px' }}>İşlemler</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {codes?.map((item) => (
                                        <tr key={item.id} style={{ borderBottom: '1px solid #f5f5f5' }}>
                                            <td style={{ padding: '8px', fontFamily: 'monospace' }}>
                                                {editingCode?.id === item.id ? (
                                                    <div style={{ display: 'flex', gap: '8px' }}>
                                                        <input
                                                            value={editingCode.code}
                                                            onChange={(e) => setEditingCode({ ...editingCode, code: e.target.value })}
                                                            style={{ padding: '4px', borderRadius: '4px', border: '1px solid #ddd' }}
                                                        />
                                                        <Button type="button" variant="ghost" size="small" onClick={handleUpdate} aria-label="Onayla">✓</Button>
                                                        <Button type="button" variant="ghost" size="small" onClick={() => setEditingCode(null)} aria-label="İptal">✕</Button>
                                                    </div>
                                                ) : (
                                                    item.code
                                                )}
                                            </td>
                                            <td style={{ padding: '8px' }}>
                                                <span style={{
                                                    padding: '2px 8px',
                                                    borderRadius: '12px',
                                                    backgroundColor: item.used ? '#ffebee' : '#e8f5e9',
                                                    color: item.used ? '#c62828' : '#2e7d32',
                                                    fontSize: '12px'
                                                }}>
                                                    {item.used ? 'Kullanıldı' : 'Müsait'}
                                                </span>
                                            </td>
                                            <td style={{ padding: '8px', fontSize: '14px', color: '#666' }}>
                                                {item.usedByUsername || '-'}
                                            </td>
                                            <td style={{ padding: '8px' }}>
                                                {!item.used && (
                                                    <div style={{ display: 'flex', gap: '8px' }}>
                                                        <Button type="button" variant="secondary" size="small" onClick={() => setEditingCode({ id: item.id, code: item.code })}>Düzenle</Button>
                                                        <Button type="button" variant="danger" size="small" onClick={() => handleDelete(item.id)}>Sil</Button>
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                    {codes?.length === 0 && (
                                        <tr>
                                            <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: '#666' }}>
                                                Henüz erişim kodu eklenmemiş.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default BookAccessCodesPage;
