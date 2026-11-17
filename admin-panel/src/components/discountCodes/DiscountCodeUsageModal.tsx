import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { useDiscountCodeUsages } from '../../hooks/useDiscountCodes';
import Button from '../common/Button';

interface DiscountCodeUsageModalProps {
    codeId: number;
    code: string;
    isOpen: boolean;
    onClose: () => void;
}

const PAGE_SIZE = 20;

const DiscountCodeUsageModal: React.FC<DiscountCodeUsageModalProps> = ({ codeId, code, isOpen, onClose }) => {
    const [page, setPage] = useState(0);

    const { data, isLoading, error } = useDiscountCodeUsages(codeId, page, PAGE_SIZE);

    const totalPages = data?.totalPages ?? 0;
    const usages = data?.content ?? [];

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Kullanımlar - ${code}`}>
            {isLoading && <div>Yükleniyor...</div>}
            {error && <div style={{ color: 'red' }}>Kullanım geçmişi yüklenemedi.</div>}

            {!isLoading && !error && usages.length === 0 && (
                <div>Bu indirim kodu henüz kullanılmamış.</div>
            )}

            {!isLoading && !error && usages.length > 0 && (
                <>
                    <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '16px' }}>
                        <thead>
                            <tr style={{ backgroundColor: '#f5f5f5', textAlign: 'left' }}>
                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Kullanıcı Adı</th>
                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Email</th>
                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>Kullanım Tarihi</th>
                                <th style={{ padding: '8px', borderBottom: '1px solid #ddd' }}>İşlem ID</th>
                            </tr>
                        </thead>
                        <tbody>
                            {usages.map((u) => (
                                <tr key={u.id} style={{ borderBottom: '1px solid #eee' }}>
                                    <td style={{ padding: '8px' }}>{u.username}</td>
                                    <td style={{ padding: '8px' }}>{u.email}</td>
                                    <td style={{ padding: '8px' }}>
                                        {new Date(u.usedAt).toLocaleString('tr-TR')}
                                    </td>
                                    <td style={{ padding: '8px' }}>{u.transactionId ?? '-'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {totalPages > 1 && (
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', alignItems: 'center' }}>
                            <Button variant="secondary" size="small" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Önceki</Button>
                            <span>Sayfa {page + 1} / {totalPages}</span>
                            <Button variant="secondary" size="small" disabled={page === totalPages - 1} onClick={() => setPage((p) => p + 1)}>Sonraki</Button>
                        </div>
                    )}
                </>
            )}
        </Modal>
    );
};

export default DiscountCodeUsageModal;

