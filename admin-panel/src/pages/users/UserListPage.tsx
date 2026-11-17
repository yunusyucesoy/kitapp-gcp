import React from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/common/Button';

const UserListPage: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div style={{ padding: '20px', maxWidth: '900px', margin: '0 auto' }}>
            <div
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '24px',
                }}
            >
                <h2 style={{ margin: 0 }}>Kullanıcı Yönetimi</h2>
                <Button variant="primary" onClick={() => navigate('/users/add')}>
                    + Yeni Admin Oluştur
                </Button>
            </div>

            <div
                style={{
                    backgroundColor: '#fff8e1',
                    border: '1px solid #ffe082',
                    padding: '20px',
                    borderRadius: '8px',
                    marginBottom: '24px',
                }}
            >
                <h3 style={{ margin: '0 0 8px 0', color: '#795548', fontSize: '15px' }}>
                    Kullanıcı listesi yakında
                </h3>
                <p style={{ margin: 0, color: '#5d4037', fontSize: '14px', lineHeight: 1.5 }}>
                    Mevcut admin ve super admin kullanıcılarını listeleme özelliği backend tarafında
                    hazırlanıyor. Şu anda yalnızca yeni admin/super admin oluşturma işlemi yapılabilir.
                </p>
            </div>

            <div
                style={{
                    backgroundColor: '#fff',
                    padding: '24px',
                    borderRadius: '8px',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                }}
            >
                <h3 style={{ margin: '0 0 12px 0', fontSize: '16px' }}>Yetki Bilgisi</h3>
                <ul style={{ margin: 0, paddingLeft: '20px', color: '#555', fontSize: '14px', lineHeight: 1.8 }}>
                    <li>
                        <strong>Admin:</strong> Tüm içerik yönetimi yetkilerine sahiptir (kitap, soru, yayınevi,
                        indirim kodu, satın alma görüntüleme).
                    </li>
                    <li>
                        <strong>Super Admin:</strong> Admin yetkilerine ek olarak yeni admin/super admin hesabı
                        oluşturabilir.
                    </li>
                </ul>
            </div>
        </div>
    );
};

export default UserListPage;
