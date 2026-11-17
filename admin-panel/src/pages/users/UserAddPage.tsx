import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreateAdminUser } from '../../hooks/useUsers';
import AdminUserForm from '../../components/forms/AdminUserForm';
import Button from '../../components/common/Button';
import type { AdminUserSchema } from '../../validations/user.schema';
import type { AdminUserRequest } from '../../types/user.types';

const UserAddPage: React.FC = () => {
    const navigate = useNavigate();
    const createMutation = useCreateAdminUser();
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const handleSubmit = async (data: AdminUserSchema) => {
        setErrorMessage(null);
        setSuccessMessage(null);
        try {
            const created = await createMutation.mutateAsync(data as AdminUserRequest);
            const roleLabel = created.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Admin';
            setSuccessMessage(
                `${roleLabel} hesabı başarıyla oluşturuldu: ${created.firstName} ${created.lastName} (@${created.username})`,
            );
            setTimeout(() => navigate('/users'), 1500);
        } catch (err: any) {
            console.error('Create admin user failed', err);
            const apiMessage =
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                err?.message ||
                'Kullanıcı oluşturulurken bir hata oluştu.';
            setErrorMessage(apiMessage);
        }
    };

    return (
        <div style={{ padding: '20px', maxWidth: '900px', margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', gap: '16px' }}>
                <Button variant="ghost" size="small" onClick={() => navigate('/users')} type="button">
                    ← Geri
                </Button>
                <h2 style={{ margin: 0 }}>Yeni Admin / Super Admin Oluştur</h2>
            </div>

            {errorMessage && (
                <div
                    style={{
                        backgroundColor: '#ffebee',
                        color: '#c62828',
                        padding: '12px 16px',
                        borderRadius: '6px',
                        marginBottom: '16px',
                        fontSize: '14px',
                    }}
                >
                    {errorMessage}
                </div>
            )}

            {successMessage && (
                <div
                    style={{
                        backgroundColor: '#e8f5e9',
                        color: '#2e7d32',
                        padding: '12px 16px',
                        borderRadius: '6px',
                        marginBottom: '16px',
                        fontSize: '14px',
                    }}
                >
                    {successMessage}
                </div>
            )}

            <div
                style={{
                    backgroundColor: '#fff',
                    padding: '24px',
                    borderRadius: '8px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                }}
            >
                <AdminUserForm onSubmit={handleSubmit} isLoading={createMutation.isPending} />
            </div>
        </div>
    );
};

export default UserAddPage;
