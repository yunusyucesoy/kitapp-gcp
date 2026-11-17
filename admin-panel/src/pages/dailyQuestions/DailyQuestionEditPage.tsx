import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDailyQuestion, useUpdateDailyQuestion } from '../../hooks/useDailyQuestions';
import DailyQuestionForm from '../../components/forms/DailyQuestionForm';
import Button from '../../components/common/Button';

const DailyQuestionEditPage: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { data: question, isLoading } = useDailyQuestion(Number(id));
    const updateMutation = useUpdateDailyQuestion();

    const handleSubmit = async (data: any) => {
        try {
            // Ensure time format is HH:mm:ss
            const formattedData = {
                ...data,
                startTime: data.startTime.length === 5 ? `${data.startTime}:00` : data.startTime,
                endTime: data.endTime.length === 5 ? `${data.endTime}:00` : data.endTime,
            };

            await updateMutation.mutateAsync({ id: Number(id), data: formattedData });
            navigate('/daily-questions');
        } catch (error) {
            console.error('Update failed', error);
            alert('Güncelleme sırasında bir hata oluştu.');
        }
    };

    if (isLoading) return <div>Yükleniyor...</div>;
    if (!question) return <div>Soru bulunamadı.</div>;

    return (
        <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', gap: '16px' }}>
                <Button variant="ghost" size="small" onClick={() => navigate('/daily-questions')} type="button">← Geri</Button>
                <h2>Günlük Soruyu Düzenle</h2>
            </div>

            <div style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <DailyQuestionForm
                    initialValues={{
                        ...question,
                        videoUrl: question.videoUrl || undefined,
                        explanation: question.explanation || undefined,
                    }}
                    onSubmit={handleSubmit}
                    isLoading={updateMutation.isPending}
                    submitLabel="Güncelle"
                    isEditMode={true}
                />
            </div>
        </div>
    );
};

export default DailyQuestionEditPage;
