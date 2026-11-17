import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCreateDailyQuestion } from '../../hooks/useDailyQuestions';
import DailyQuestionForm from '../../components/forms/DailyQuestionForm';
import Button from '../../components/common/Button';

const DailyQuestionAddPage: React.FC = () => {
    const navigate = useNavigate();
    const createMutation = useCreateDailyQuestion();

    const handleSubmit = async (data: any) => {
        try {
            // Ensure time format is HH:mm:ss (HTML input gives HH:mm)
            const formattedData = {
                ...data,
                startTime: data.startTime.length === 5 ? `${data.startTime}:00` : data.startTime,
                endTime: data.endTime.length === 5 ? `${data.endTime}:00` : data.endTime,
            };

            await createMutation.mutateAsync(formattedData);
            navigate('/daily-questions');
        } catch (error) {
            console.error('Create failed', error);
            alert('Soru oluşturulurken bir hata oluştu.');
        }
    };

    return (
        <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px', gap: '16px' }}>
                <Button variant="ghost" size="small" onClick={() => navigate('/daily-questions')} type="button">← Geri</Button>
                <h2>Yeni Günlük Soru Ekle</h2>
            </div>

            <div style={{ backgroundColor: '#fff', padding: '24px', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
                <DailyQuestionForm
                    onSubmit={handleSubmit}
                    isLoading={createMutation.isPending}
                />
            </div>
        </div>
    );
};

export default DailyQuestionAddPage;
