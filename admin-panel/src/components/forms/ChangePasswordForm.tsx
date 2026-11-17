import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { changePasswordSchema, type ChangePasswordSchema } from '../../validations/password.schema';
import Button from '../common/Button';

interface ChangePasswordFormProps {
    onSubmit: (data: ChangePasswordSchema) => void;
    isLoading?: boolean;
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

const ChangePasswordForm: React.FC<ChangePasswordFormProps> = ({ onSubmit, isLoading = false }) => {
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<ChangePasswordSchema>({
        resolver: zodResolver(changePasswordSchema),
    });

    const submit = handleSubmit((data) => {
        onSubmit(data);
        reset();
    });

    return (
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '420px' }}>
            <div>
                <label style={labelStyle}>Mevcut Şifre</label>
                <input {...register('currentPassword')} type="password" autoComplete="current-password" style={inputStyle} />
                {errors.currentPassword && <span style={errorStyle}>{errors.currentPassword.message}</span>}
            </div>
            <div>
                <label style={labelStyle}>Yeni Şifre</label>
                <input {...register('newPassword')} type="password" autoComplete="new-password" style={inputStyle} />
                {errors.newPassword && <span style={errorStyle}>{errors.newPassword.message}</span>}
            </div>
            <div>
                <label style={labelStyle}>Yeni Şifre (Tekrar)</label>
                <input {...register('confirmPassword')} type="password" autoComplete="new-password" style={inputStyle} />
                {errors.confirmPassword && <span style={errorStyle}>{errors.confirmPassword.message}</span>}
            </div>

            <Button type="submit" variant="primary" size="large" disabled={isLoading}>
                {isLoading ? 'Güncelleniyor...' : 'Şifreyi Değiştir'}
            </Button>
        </form>
    );
};

export default ChangePasswordForm;
