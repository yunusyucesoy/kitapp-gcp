import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { adminUserSchema, type AdminUserSchema } from '../../validations/user.schema';
import { useCities } from '../../hooks/useCities';
import Button from '../common/Button';

interface AdminUserFormProps {
    onSubmit: (data: AdminUserSchema) => void;
    isLoading?: boolean;
    submitLabel?: string;
}

const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px',
    borderRadius: '6px',
    border: '1px solid #ddd',
    boxSizing: 'border-box',
    fontSize: '14px',
};

const labelStyle: React.CSSProperties = {
    display: 'block',
    marginBottom: '6px',
    color: '#333',
    fontSize: '13px',
    fontWeight: 500,
};

const errorStyle: React.CSSProperties = {
    color: '#d32f2f',
    fontSize: '12px',
    marginTop: '4px',
    display: 'block',
};

const sectionStyle: React.CSSProperties = {
    backgroundColor: '#fafafa',
    border: '1px solid #eee',
    borderRadius: '8px',
    padding: '16px',
};

const AdminUserForm: React.FC<AdminUserFormProps> = ({
    onSubmit,
    isLoading = false,
    submitLabel = 'Oluştur',
}) => {
    const { data: cities, isLoading: isCitiesLoading } = useCities();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<AdminUserSchema>({
        resolver: zodResolver(adminUserSchema),
        defaultValues: {
            role: 'ADMIN',
        },
    });

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '720px' }}
        >
            <div style={sectionStyle}>
                <h3 style={{ margin: '0 0 16px 0', fontSize: '16px' }}>Hesap Bilgileri</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                        <label style={labelStyle}>Ad *</label>
                        <input {...register('firstName')} type="text" style={inputStyle} />
                        {errors.firstName && <span style={errorStyle}>{errors.firstName.message}</span>}
                    </div>
                    <div>
                        <label style={labelStyle}>Soyad *</label>
                        <input {...register('lastName')} type="text" style={inputStyle} />
                        {errors.lastName && <span style={errorStyle}>{errors.lastName.message}</span>}
                    </div>
                    <div>
                        <label style={labelStyle}>Email *</label>
                        <input {...register('email')} type="email" style={inputStyle} />
                        {errors.email && <span style={errorStyle}>{errors.email.message}</span>}
                    </div>
                    <div>
                        <label style={labelStyle}>Telefon Numarası *</label>
                        <input
                            {...register('phoneNumber')}
                            type="tel"
                            placeholder="+905551234567"
                            style={inputStyle}
                        />
                        {errors.phoneNumber && <span style={errorStyle}>{errors.phoneNumber.message}</span>}
                    </div>
                    <div>
                        <label style={labelStyle}>Kullanıcı Adı *</label>
                        <input {...register('username')} type="text" style={inputStyle} />
                        {errors.username && <span style={errorStyle}>{errors.username.message}</span>}
                    </div>
                    <div>
                        <label style={labelStyle}>Şifre *</label>
                        <input {...register('password')} type="password" style={inputStyle} />
                        {errors.password && <span style={errorStyle}>{errors.password.message}</span>}
                    </div>
                    <div>
                        <label style={labelStyle}>Cinsiyet *</label>
                        <select {...register('gender')} style={inputStyle} defaultValue="">
                            <option value="" disabled>
                                Seçiniz
                            </option>
                            <option value="KADIN">Kadın</option>
                            <option value="ERKEK">Erkek</option>
                            <option value="DIGER">Diğer</option>
                        </select>
                        {errors.gender && <span style={errorStyle}>{errors.gender.message}</span>}
                    </div>
                    <div>
                        <label style={labelStyle}>Şehir *</label>
                        <select
                            {...register('city')}
                            style={inputStyle}
                            defaultValue=""
                            disabled={isCitiesLoading}
                        >
                            <option value="" disabled>
                                {isCitiesLoading ? 'Yükleniyor...' : 'Şehir seçiniz'}
                            </option>
                            {cities?.map((c) => (
                                <option key={c} value={c}>
                                    {c}
                                </option>
                            ))}
                        </select>
                        {errors.city && <span style={errorStyle}>{errors.city.message}</span>}
                    </div>
                </div>
            </div>

            <div style={sectionStyle}>
                <h3 style={{ margin: '0 0 16px 0', fontSize: '16px' }}>Rol *</h3>
                <div style={{ display: 'flex', gap: '24px' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                        <input {...register('role')} type="radio" value="ADMIN" />
                        <span>
                            <strong>Admin</strong>
                            <span style={{ display: 'block', color: '#666', fontSize: '12px' }}>
                                İçerik yönetimi tüm yetkileri
                            </span>
                        </span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                        <input {...register('role')} type="radio" value="SUPER_ADMIN" />
                        <span>
                            <strong>Super Admin</strong>
                            <span style={{ display: 'block', color: '#666', fontSize: '12px' }}>
                                Tüm yetkiler + admin yönetimi
                            </span>
                        </span>
                    </label>
                </div>
                {errors.role && <span style={errorStyle}>{errors.role.message}</span>}
            </div>


            <Button type="submit" variant="primary" size="large" disabled={isLoading}>
                {isLoading ? 'Oluşturuluyor...' : submitLabel}
            </Button>
        </form>
    );
};

export default AdminUserForm;
