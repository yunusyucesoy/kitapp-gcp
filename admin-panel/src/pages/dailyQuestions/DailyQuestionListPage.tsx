import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useDailyQuestions, useDeleteDailyQuestion } from '../../hooks/useDailyQuestions';
import { AuthenticatedImage } from '../../components/common/AuthenticatedImage';
import Button from '../../components/common/Button';

const DailyQuestionListPage: React.FC = () => {
    const navigate = useNavigate();
    const { data: questions, isLoading } = useDailyQuestions();
    const deleteMutation = useDeleteDailyQuestion();

    const handleDelete = async (id: number) => {
        if (window.confirm('Bu soruyu silmek istediğinize emin misiniz?')) {
            try {
                await deleteMutation.mutateAsync(id);
            } catch (error) {
                console.error('Delete failed', error);
                alert('Silme işlemi başarısız oldu.');
            }
        }
    };

    if (isLoading) return <div>Yükleniyor...</div>;

    return (
        <div style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h2>Günlük Sorular</h2>
                <Button variant="primary" size="medium" onClick={() => navigate('/daily-questions/add')}>
                    Yeni Soru Ekle
                </Button>
            </div>

            <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,0.2)' }}>
                    <thead>
                        <tr style={{ backgroundColor: '#f5f5f5', textAlign: 'left' }}>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Görsel</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Tarih</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Saat</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>Durum</th>
                            <th style={{ padding: '12px', borderBottom: '1px solid #ddd' }}>İşlemler</th>
                        </tr>
                    </thead>
                    <tbody>
                        {questions?.map((question) => (
                            <tr key={question.id} style={{ borderBottom: '1px solid #eee' }}>
                                <td style={{ padding: '12px' }}>
                                    <AuthenticatedImage
                                        entityType="daily-question"
                                        entityId={question.id}
                                        alt="Soru"
                                        style={{ height: '50px', objectFit: 'contain' }}
                                    />
                                </td>
                                <td style={{ padding: '12px' }}>{question.displayDate}</td>
                                <td style={{ padding: '12px' }}>{question.startTime} - {question.endTime}</td>
                                <td style={{ padding: '12px' }}>
                                    <span style={{
                                        padding: '4px 8px',
                                        borderRadius: '4px',
                                        backgroundColor: question.active ? '#e8f5e9' : '#ffebee',
                                        color: question.active ? '#2e7d32' : '#c62828',
                                        fontSize: '12px'
                                    }}>
                                        {question.active ? 'Aktif' : 'Pasif'}
                                    </span>
                                </td>
                                <td style={{ padding: '12px' }}>
                                    <Button variant="secondary" size="small" onClick={() => navigate(`/daily-questions/edit/${question.id}`)} style={{ marginRight: '8px' }}>Düzenle</Button>
                                    <Button variant="danger" size="small" onClick={() => handleDelete(question.id)}>Sil</Button>
                                </td>
                            </tr>
                        ))}
                        {questions?.length === 0 && (
                            <tr>
                                <td colSpan={5} style={{ padding: '24px', textAlign: 'center', color: '#666' }}>
                                    Henüz günlük soru eklenmemiş.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default DailyQuestionListPage;
