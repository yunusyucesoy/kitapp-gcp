import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { loginSchema, type LoginSchema } from '../validations/auth.schema';
import { authApi } from '../api/auth.api';
import { useAuthStore } from '../store/authStore';
import { Role } from '../types/enums';
import Button from '../components/common/Button';

const LoginPage: React.FC = () => {
    const navigate = useNavigate();
    const login = useAuthStore((state) => state.login);
    const patchUser = useAuthStore((state) => state.patchUser);
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<LoginSchema>({
        resolver: zodResolver(loginSchema),
    });

    const onSubmit = async (data: LoginSchema) => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await authApi.login(data);

            const isAllowed = response.role === Role.ADMIN || response.role === Role.SUPER_ADMIN;
            if (!isAllowed) {
                setError('Bu panele sadece Admin ve Super Admin yetkisine sahip kullanıcılar erişebilir.');
                setIsLoading(false);
                return;
            }

            login(response);

            // JwtResponse firstName/lastName içermiyor; profili çekip store'u zenginleştir.
            // Hata olursa login'i bloklamayız — yalnızca display name boş kalır.
            try {
                const profile = await authApi.getProfile();
                patchUser({
                    firstName: profile.firstName,
                    lastName: profile.lastName,
                    phoneNumber: profile.phoneNumber,
                });
            } catch (profileErr) {
                console.warn('Profile fetch after login failed', profileErr);
            }

            navigate('/');
        } catch (err: any) {
            console.error('Login error:', err);
            setError(err.response?.data?.message || 'Giriş yapılırken bir hata oluştu.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100vh',
            backgroundColor: '#f5f5f5'
        }}>
            <div style={{
                backgroundColor: '#fff',
                padding: '40px',
                borderRadius: '8px',
                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                width: '100%',
                maxWidth: '400px'
            }}>
                <h1 style={{ textAlign: 'center', marginBottom: '24px', color: '#333' }}>Admin Girişi</h1>

                {error && (
                    <div style={{
                        backgroundColor: '#ffebee',
                        color: '#c62828',
                        padding: '12px',
                        borderRadius: '4px',
                        marginBottom: '16px',
                        fontSize: '14px'
                    }}>
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)}>
                    <div style={{ marginBottom: '16px' }}>
                        <label style={{ display: 'block', marginBottom: '8px', color: '#555' }}>Kullanıcı Adı veya E-posta</label>
                        <input
                            {...register('identifier')}
                            type="text"
                            style={{
                                width: '100%',
                                padding: '10px',
                                borderRadius: '4px',
                                border: '1px solid #ddd',
                                boxSizing: 'border-box'
                            }}
                        />
                        {errors.identifier && (
                            <span style={{ color: '#d32f2f', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                                {errors.identifier.message}
                            </span>
                        )}
                    </div>

                    <div style={{ marginBottom: '24px' }}>
                        <label style={{ display: 'block', marginBottom: '8px', color: '#555' }}>Şifre</label>
                        <input
                            {...register('password')}
                            type="password"
                            style={{
                                width: '100%',
                                padding: '10px',
                                borderRadius: '4px',
                                border: '1px solid #ddd',
                                boxSizing: 'border-box'
                            }}
                        />
                        {errors.password && (
                            <span style={{ color: '#d32f2f', fontSize: '12px', marginTop: '4px', display: 'block' }}>
                                {errors.password.message}
                            </span>
                        )}
                    </div>

                    <Button type="submit" variant="primary" size="large" fullWidth disabled={isLoading}>
                        {isLoading ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
                    </Button>
                </form>
            </div>
        </div>
    );
};

export default LoginPage;
