import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAdminPurchases } from '../../hooks/usePurchases';
import { PurchaseStatus, type PurchaseResponse } from '../../types/purchase.types';
import type { PurchaseSearchFilters } from '../../api/purchaseAdmin.api';
import Button from '../../components/common/Button';

const PAGE_SIZE = 20;

const PurchaseListPage: React.FC = () => {
    const navigate = useNavigate();

    type FilterFormValues = {
        username: string;
        bookTitle: string;
        status: string;
        transactionId: string;
        startDate: string;
        endDate: string;
        minPrice: string;
        maxPrice: string;
    };

    const defaultValues: FilterFormValues = {
        username: '',
        bookTitle: '',
        status: '',
        transactionId: '',
        startDate: '',
        endDate: '',
        minPrice: '',
        maxPrice: '',
    };

    const { register, handleSubmit, reset } = useForm<FilterFormValues>({
        defaultValues,
    });

    const [page, setPage] = useState(0);

    const buildFiltersFromValues = (values: FilterFormValues, pageOverride?: number): PurchaseSearchFilters => ({
        username: values.username?.trim() || undefined,
        bookTitle: values.bookTitle?.trim() || undefined,
        status: values.status || undefined,
        transactionId: values.transactionId?.trim() || undefined,
        startDate: values.startDate ? new Date(values.startDate).toISOString() : undefined,
        endDate: values.endDate ? new Date(values.endDate).toISOString() : undefined,
        minPrice: values.minPrice ? Number(values.minPrice) : undefined,
        maxPrice: values.maxPrice ? Number(values.maxPrice) : undefined,
        page: pageOverride ?? page,
        size: PAGE_SIZE,
    });

    const [lastValues, setLastValues] = useState<FilterFormValues>(defaultValues);
    const [queryFilters, setQueryFilters] = useState<PurchaseSearchFilters>(() =>
        buildFiltersFromValues(defaultValues, 0),
    );

    const { data, isLoading, isError } = useAdminPurchases(queryFilters);

    const purchases = data?.content ?? [];
    const totalPages = data?.totalPages ?? 0;

    const handleResetFilters = () => {
        reset(defaultValues);
        setLastValues(defaultValues);
        setPage(0);
        setQueryFilters(buildFiltersFromValues(defaultValues, 0));
    };

    const handleApplyFilters = (values: FilterFormValues) => {
        setPage(0);
        setLastValues(values);
        setQueryFilters(buildFiltersFromValues(values, 0));
    };

    if (isLoading) {
        return <div style={{ padding: '20px' }}>Yükleniyor...</div>;
    }

    if (isError) {
        return <div style={{ padding: '20px', color: 'red' }}>Satın alma geçmişi yüklenirken bir hata oluştu.</div>;
    }

    return (
        <div style={{ padding: '20px' }}>
            <h2>Satın Alma Geçmişi</h2>

            {/* Filters */}
            <form
                onSubmit={handleSubmit(handleApplyFilters)}
                style={{
                    marginTop: '16px',
                    marginBottom: '20px',
                    padding: '16px',
                    backgroundColor: '#fff',
                    borderRadius: '8px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                }}
            >
                {/* First row: 4 kolon */}
                <div style={{ display: 'flex', gap: '16px' }}>
                    <div style={{ flex: 1 }}>
                        <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#555' }}>Kullanıcı adı</label>
                        <input
                            type="text"
                            {...register('username')}
                            placeholder="Kullanıcı adı ile ara"
                            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                        />
                    </div>

                    <div style={{ flex: 1 }}>
                        <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#555' }}>Kitap adı</label>
                        <input
                            type="text"
                            {...register('bookTitle')}
                            placeholder="Kitap adı ile ara"
                            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                        />
                    </div>

                    <div style={{ flex: 1 }}>
                        <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#555' }}>Durum</label>
                        <select
                            {...register('status')}
                            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                        >
                            <option value="">Tümü</option>
                            {Object.values(PurchaseStatus).map((s) => (
                                <option key={s} value={s}>
                                    {s}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div style={{ flex: 1 }}>
                        <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#555' }}>Transaction ID</label>
                        <input
                            type="text"
                            {...register('transactionId')}
                            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                        />
                    </div>
                </div>

                {/* Second row: 4 kolon */}
                <div style={{ display: 'flex', gap: '16px' }}>
                    <div style={{ flex: 1 }}>
                        <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#555' }}>Başlangıç Tarihi</label>
                        <input
                            type="datetime-local"
                            {...register('startDate')}
                            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                        />
                    </div>

                    <div style={{ flex: 1 }}>
                        <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#555' }}>Bitiş Tarihi</label>
                        <input
                            type="datetime-local"
                            {...register('endDate')}
                            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                        />
                    </div>

                    <div style={{ flex: 1 }}>
                        <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#555' }}>Min. Tutar</label>
                        <input
                            type="number"
                            {...register('minPrice')}
                            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                        />
                    </div>

                    <div style={{ flex: 1 }}>
                        <label style={{ display: 'block', marginBottom: '4px', fontSize: '12px', color: '#555' }}>Maks. Tutar</label>
                        <input
                            type="number"
                            {...register('maxPrice')}
                            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                        />
                    </div>
                </div>

                {/* Actions row */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '4px' }}>
                    <Button type="button" variant="secondary" size="medium" onClick={handleResetFilters}>
                        Filtreleri Temizle
                    </Button>
                    <Button type="submit" variant="primary" size="medium">
                        Filtreleri Uygula
                    </Button>
                </div>
            </form>

            {/* Table */}
            <div style={{ overflowX: 'auto' }}>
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
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>ID</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Kullanıcı</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Tarih</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Toplam</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Durum</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Ödeme Yöntemi</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>İndirim Kodu</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>İşlemler</th>
                        </tr>
                    </thead>
                    <tbody>
                        {purchases.map((purchase: PurchaseResponse) => (
                            <tr key={purchase.id} style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '12px' }}>{purchase.id}</td>
                                <td style={{ padding: '12px' }}>{purchase.userName}{purchase.userUsername ? ` (@${purchase.userUsername})` : ''}</td>
                                <td style={{ padding: '12px' }}>
                                    {purchase.purchaseDate ? new Date(purchase.purchaseDate).toLocaleString('tr-TR') : '-'}
                                </td>
                                <td style={{ padding: '12px' }}>{Number(purchase.finalPrice).toFixed(2)} TL</td>
                                <td style={{ padding: '12px' }}>
                                    <span
                                        style={{
                                            padding: '4px 8px',
                                            borderRadius: '4px',
                                            backgroundColor: '#e3f2fd',
                                            fontSize: '12px',
                                        }}
                                    >
                                        {purchase.status}
                                    </span>
                                </td>
                                <td style={{ padding: '12px' }}>{purchase.paymentMethod}</td>
                                <td style={{ padding: '12px' }}>{purchase.discountCode ?? '-'}</td>
                                <td style={{ padding: '12px' }}>
                                    <Button variant="secondary" size="small" onClick={() => navigate(`/purchases/${purchase.id}`)}>
                                        Detay
                                    </Button>
                                </td>
                            </tr>
                        ))}
                        {purchases.length === 0 && (
                            <tr>
                                <td colSpan={8} style={{ padding: '24px', textAlign: 'center', color: '#666' }}>
                                    Kriterlere uygun satın alma bulunamadı.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '20px', gap: '8px' }}>
                    <Button variant="secondary" size="medium" disabled={page === 0} onClick={() => { setPage((p) => { const next = p - 1; setQueryFilters(buildFiltersFromValues(lastValues, next)); return next; }); }}>
                        Önceki
                    </Button>
                    <span style={{ padding: '8px' }}>
                        Sayfa {page + 1} / {totalPages}
                    </span>
                    <Button variant="secondary" size="medium" disabled={page === totalPages - 1} onClick={() => { setPage((p) => { const next = p + 1; setQueryFilters(buildFiltersFromValues(lastValues, next)); return next; }); }}>
                        Sonraki
                    </Button>
                </div>
            )}
        </div>
    );
};

export default PurchaseListPage;

