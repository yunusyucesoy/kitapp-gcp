import React, { useState } from 'react';
import { useMyProfile, useChangePassword } from '../../hooks/useProfile';
import ChangePasswordForm from '../../components/forms/ChangePasswordForm';
import { showToast } from '../../components/common/Toast';
import type { ChangePasswordSchema } from '../../validations/password.schema';

const sectionStyle: React.CSSProperties = {
    backgroundColor: '#fff',
    borderRadius: '8px',
    padding: '24px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
    marginBottom: '20px',
};

const fieldRow: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: '160px 1fr',
    gap: '12px',
    padding: '8px 0',
    borderBottom: '1px solid #f5f5f5',
    fontSize: '14px',
};

const ProfilePage: React.FC = () => {
    const { data: profile, isLoading, isError } = useMyProfile();
    const changePassword = useChangePassword();
    const [pwError, setPwError] = useState<string | null>(null);

    const roleLabel = (() => {
        switch (profile?.role) {
            case 'SUPER_ADMIN':
                return 'Super Admin';
            case 'ADMIN':
                return 'Admin';
            default:
                return profile?.role ?? '-';
        }
    })();

    const handleSubmit = async (data: ChangePasswordSchema) => {
        setPwError(null);
        try {
            const res = await changePassword.mutateAsync(data);
            showToast({
                message: res.message ?? 'Şifre başarıyla güncellendi.',
                variant: 'success',
            });
        } catch (err: any) {
            const apiMessage =
                err?.response?.data?.message ||
                err?.response?.data?.error ||
                err?.message ||
                'Şifre güncellenemedi.';
            setPwError(apiMessage);
            showToast({ message: apiMessage, variant: 'error' });
        }
    };

    if (isLoading) {
        return <div style={{ padding: '20px' }}>Profil yükleniyor...</div>;
    }
    if (isError || !profile) {
        return <div style={{ padding: '20px' }}>Profil bilgileri alınamadı.</div>;
    }

    return (
        <div style={{ padding: '20px', maxWidth: '900px', margin: '0 auto' }}>
            <h2 style={{ marginTop: 0, marginBottom: '24px' }}>Profilim</h2>

            <section style={sectionStyle}>
                <h3 style={{ marginTop: 0, fontSize: '16px' }}>Hesap Bilgileri</h3>
                <div style={fieldRow}>
                    <span style={{ color: '#666' }}>Ad Soyad</span>
                    <span>
                        {profile.firstName} {profile.lastName}
                    </span>
                </div>
                <div style={fieldRow}>
                    <span style={{ color: '#666' }}>Kullanıcı Adı</span>
                    <span>@{profile.username}</span>
                </div>
                <div style={fieldRow}>
                    <span style={{ color: '#666' }}>Email</span>
                    <span>{profile.email}</span>
                </div>
                <div style={fieldRow}>
                    <span style={{ color: '#666' }}>Telefon</span>
                    <span>{profile.phoneNumber ?? '-'}</span>
                </div>
                <div style={fieldRow}>
                    <span style={{ color: '#666' }}>Rol</span>
                    <span>{roleLabel}</span>
                </div>
            </section>

            <section style={sectionStyle}>
                <h3 style={{ marginTop: 0, fontSize: '16px' }}>Şifre Değiştir</h3>
                <p style={{ color: '#666', fontSize: '13px', marginTop: 0, marginBottom: '16px' }}>
                    En az 8 karakter, büyük/küçük harf, rakam ve özel karakter içermelidir.
                </p>
                {pwError && (
                    <div
                        style={{
                            backgroundColor: '#ffebee',
                            color: '#c62828',
                            padding: '10px 14px',
                            borderRadius: '6px',
                            fontSize: '13px',
                            marginBottom: '16px',
                        }}
                    >
                        {pwError}
                    </div>
                )}
                <ChangePasswordForm onSubmit={handleSubmit} isLoading={changePassword.isPending} />
            </section>
        </div>
    );
};

export default ProfilePage;
