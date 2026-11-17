import React from 'react';
import { AIAnalysisStatus } from '../../types/enums';

interface AIStatusBadgeProps {
    status: AIAnalysisStatus | null | undefined;
    message?: string | null;
}

const statusConfig: Record<
    AIAnalysisStatus,
    { label: string; bg: string; fg: string; spinner?: boolean }
> = {
    [AIAnalysisStatus.PENDING]: {
        label: 'Bekliyor',
        bg: '#fff8e1',
        fg: '#f57c00',
    },
    [AIAnalysisStatus.PROCESSING]: {
        label: 'İşleniyor',
        bg: '#e3f2fd',
        fg: '#1976d2',
        spinner: true,
    },
    [AIAnalysisStatus.COMPLETED]: {
        label: 'Tamamlandı',
        bg: '#e8f5e9',
        fg: '#2e7d32',
    },
    [AIAnalysisStatus.FAILED]: {
        label: 'Başarısız',
        bg: '#ffebee',
        fg: '#c62828',
    },
};

export const AIStatusBadge: React.FC<AIStatusBadgeProps> = ({ status, message }) => {
    if (!status) {
        return (
            <span
                style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '4px 10px',
                    borderRadius: '12px',
                    backgroundColor: '#f5f5f5',
                    color: '#999',
                    fontSize: '12px',
                    fontWeight: 500,
                }}
            >
                AI Durumu Bilinmiyor
            </span>
        );
    }

    const config = statusConfig[status];

    return (
        <span
            title={message ?? undefined}
            style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '12px',
                backgroundColor: config.bg,
                color: config.fg,
                fontSize: '12px',
                fontWeight: 500,
            }}
        >
            {config.spinner && (
                <span
                    style={{
                        width: '10px',
                        height: '10px',
                        border: `2px solid ${config.fg}`,
                        borderTopColor: 'transparent',
                        borderRadius: '50%',
                        display: 'inline-block',
                        animation: 'ai-spinner 0.8s linear infinite',
                    }}
                />
            )}
            <span>AI Analizi: {config.label}</span>
            <style>{`@keyframes ai-spinner { to { transform: rotate(360deg); } }`}</style>
        </span>
    );
};
