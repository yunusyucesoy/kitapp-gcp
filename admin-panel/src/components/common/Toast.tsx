import React, { useEffect, useState } from 'react';

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

interface ToastEventDetail {
    message: string;
    variant?: ToastVariant;
    durationMs?: number;
}

const TOAST_EVENT = 'app:toast';

/**
 * Fire-and-forget toast trigger. Decoupled from React tree so axios interceptors
 * (and any other non-component code) can show feedback without prop drilling.
 *
 * Usage:
 *   showToast({ message: 'Yetkisiz işlem', variant: 'error' });
 *
 * The <ToastHost /> component must be mounted once (in App.tsx) for messages
 * to render.
 */
export const showToast = (detail: ToastEventDetail) => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent<ToastEventDetail>(TOAST_EVENT, { detail }));
};

interface ActiveToast {
    id: number;
    message: string;
    variant: ToastVariant;
}

const variantStyles: Record<ToastVariant, React.CSSProperties> = {
    info: { background: '#e3f2fd', color: '#0d47a1', borderColor: '#90caf9' },
    success: { background: '#e8f5e9', color: '#1b5e20', borderColor: '#a5d6a7' },
    warning: { background: '#fff8e1', color: '#795548', borderColor: '#ffe082' },
    error: { background: '#ffebee', color: '#b71c1c', borderColor: '#ef9a9a' },
};

export const ToastHost: React.FC = () => {
    const [toasts, setToasts] = useState<ActiveToast[]>([]);

    useEffect(() => {
        const handler = (event: Event) => {
            const detail = (event as CustomEvent<ToastEventDetail>).detail;
            if (!detail?.message) return;
            const id = Date.now() + Math.random();
            const variant: ToastVariant = detail.variant ?? 'info';
            const duration = detail.durationMs ?? 4000;

            setToasts((prev) => [...prev, { id, message: detail.message, variant }]);

            window.setTimeout(() => {
                setToasts((prev) => prev.filter((t) => t.id !== id));
            }, duration);
        };
        window.addEventListener(TOAST_EVENT, handler);
        return () => window.removeEventListener(TOAST_EVENT, handler);
    }, []);

    if (toasts.length === 0) return null;

    return (
        <div
            style={{
                position: 'fixed',
                top: '20px',
                right: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                zIndex: 10000,
                pointerEvents: 'none',
            }}
        >
            {toasts.map((t) => (
                <div
                    key={t.id}
                    style={{
                        ...variantStyles[t.variant],
                        border: `1px solid ${variantStyles[t.variant].borderColor}`,
                        padding: '12px 16px',
                        borderRadius: '6px',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
                        fontSize: '14px',
                        maxWidth: '380px',
                        pointerEvents: 'auto',
                    }}
                >
                    {t.message}
                </div>
            ))}
        </div>
    );
};
