import React, { useState } from 'react';
import type { QuestionResponse } from '../../../types/question.types';
import { AuthenticatedImage } from '../../../components/common/AuthenticatedImage';
import { AIStatusBadge } from '../../../components/common/AIStatusBadge';
import { Modal } from '../../../components/common/Modal';
import Button from '../../../components/common/Button';
import QuestionForm from '../../../components/forms/QuestionForm';
import QuestionAnalysisForm from '../../../components/forms/QuestionAnalysisForm';
import {
    useUpdateQuestion,
    useDeleteQuestion,
    useUpdateAnalysis,
    useQuestion,
    useQuestionAIStatus,
} from '../../../hooks/useQuestions';

interface QuestionTreeItemProps {
    question: QuestionResponse;
}

const QuestionTreeItem: React.FC<QuestionTreeItemProps> = ({ question }) => {
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);

    const updateQuestion = useUpdateQuestion();
    const deleteQuestion = useDeleteQuestion();
    const updateAnalysis = useUpdateAnalysis();

    // Fetch fresh question data while modal is open (AI may have updated hints/explanation)
    const { data: freshQuestion } = useQuestion(isAnalysisModalOpen ? question.id : 0);
    const activeQuestion = freshQuestion ?? question;

    // Poll AI status only while modal is open; auto-stops when COMPLETED/FAILED
    const { data: aiStatus } = useQuestionAIStatus(question.id, isAnalysisModalOpen);

    const handleUpdate = async (data: any) => {
        try {
            await updateQuestion.mutateAsync({ id: question.id, data });
            setIsEditModalOpen(false);
        } catch (error) {
            console.error('Failed to update question', error);
            alert('Soru güncellenirken bir hata oluştu.');
        }
    };

    const handleUpdateAnalysis = async (data: any) => {
        try {
            await updateAnalysis.mutateAsync({ id: question.id, data });
            setIsAnalysisModalOpen(false);
        } catch (error) {
            console.error('Failed to update analysis', error);
            alert('Analiz güncellenirken bir hata oluştu.');
        }
    };

    const handleDelete = async () => {
        if (window.confirm('Bu soruyu silmek istediğinize emin misiniz?')) {
            await deleteQuestion.mutateAsync(question.id);
        }
    };

    return (
        <div style={{
            padding: '8px 16px',
            borderBottom: '1px solid #f0f0f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#fff',
            marginLeft: '20px',
            borderLeft: '2px solid #e0e0e0'
        }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontWeight: 'bold', color: '#666', minWidth: '24px' }}>{question.sequenceNumber}.</span>
                <div style={{ width: '40px', height: '40px', border: '1px solid #eee', borderRadius: '4px', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <AuthenticatedImage
                        entityType="question"
                        entityId={question.id}
                        alt={`Soru ${question.sequenceNumber}`}
                        style={{ maxWidth: '100%', maxHeight: '100%' }}
                    />
                </div>
                <span style={{ fontSize: '14px' }}>Cevap: <strong>{question.correctAnswer}</strong></span>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
                <Button type="button" variant="secondary" size="small" onClick={() => setIsEditModalOpen(true)}>Düzenle</Button>
                <Button type="button" variant="secondary" size="small" onClick={() => setIsAnalysisModalOpen(true)}>Analiz</Button>
                <Button type="button" variant="danger" size="small" onClick={handleDelete}>Sil</Button>
            </div>

            {/* Edit Modal */}
            <Modal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                title={`Soruyu Düzenle (#${question.sequenceNumber})`}
            >
                <QuestionForm
                    initialValues={{
                        ...question,
                        videoUrl: question.videoUrl || undefined,
                    }}
                    onSubmit={handleUpdate}
                    isLoading={updateQuestion.isPending}
                    submitLabel="Değişiklikleri Kaydet"
                    isEditMode={true}
                />
            </Modal>

            {/* Analysis Modal */}
            <Modal
                isOpen={isAnalysisModalOpen}
                onClose={() => setIsAnalysisModalOpen(false)}
                title={`Soru Analizi (#${question.sequenceNumber})`}
            >
                <div style={{ display: 'flex', gap: '16px', flexDirection: 'column' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <AIStatusBadge
                            status={aiStatus?.status ?? activeQuestion.aiAnalysisStatus}
                            message={aiStatus?.message}
                        />
                    </div>
                    <div style={{ maxHeight: '200px', overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
                        <AuthenticatedImage
                            entityType="question"
                            entityId={question.id}
                            alt="Soru"
                            style={{ maxHeight: '200px', maxWidth: '100%' }}
                        />
                    </div>
                    <QuestionAnalysisForm
                        key={`${activeQuestion.id}-${activeQuestion.aiAnalysisStatus}`}
                        initialValues={{
                            hints: activeQuestion.hints,
                            explanation: activeQuestion.explanation,
                        }}
                        onSubmit={handleUpdateAnalysis}
                        isLoading={updateAnalysis.isPending}
                    />
                </div>
            </Modal>
        </div>
    );
};

export default QuestionTreeItem;
