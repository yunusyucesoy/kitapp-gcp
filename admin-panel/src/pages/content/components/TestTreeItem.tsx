import React, { useState } from 'react';
import type { TestResponse } from '../../../types/test.types';
import { useQuestionsByTest, useCreateQuestion } from '../../../hooks/useQuestions';
import { useUpdateTest, useDeleteTest } from '../../../hooks/useTests';
import { Modal } from '../../../components/common/Modal';
import Button from '../../../components/common/Button';
import TestForm from '../../../components/forms/TestForm';
import QuestionForm from '../../../components/forms/QuestionForm';
import QuestionTreeItem from './QuestionTreeItem';

interface TestTreeItemProps {
    test: TestResponse;
}

const TestTreeItem: React.FC<TestTreeItemProps> = ({ test }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isAddQuestionModalOpen, setIsAddQuestionModalOpen] = useState(false);

    const { data: questions, isLoading } = useQuestionsByTest(isExpanded ? test.id : null);

    const updateTest = useUpdateTest();
    const deleteTest = useDeleteTest();
    const createQuestion = useCreateQuestion();

    const handleUpdate = async (data: any) => {
        try {
            await updateTest.mutateAsync({ id: test.id, data });
            setIsEditModalOpen(false);
        } catch (error) {
            console.error('Failed to update test', error);
            alert('Test güncellenirken bir hata oluştu.');
        }
    };

    const handleDelete = async () => {
        if (window.confirm('Bu testi silmek istediğinize emin misiniz?')) {
            await deleteTest.mutateAsync(test.id);
        }
    };

    const handleCreateQuestion = async (data: any) => {
        try {
            await createQuestion.mutateAsync({ ...data, testId: test.id });
            setIsAddQuestionModalOpen(false);
            if (!isExpanded) setIsExpanded(true); // Auto expand to show new question
        } catch (error) {
            console.error('Failed to create question', error);
            alert('Soru oluşturulurken bir hata oluştu.');
        }
    };

    return (
        <div style={{ marginLeft: '20px' }}>
            <div style={{
                padding: '10px 16px',
                borderBottom: '1px solid #eee',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#f9f9f9',
                borderLeft: '3px solid #81d4fa'
            }}>
                <div
                    onClick={() => setIsExpanded(!isExpanded)}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', flex: 1 }}
                >
                    <span style={{ fontSize: '12px', color: '#666' }}>{isExpanded ? '▼' : '▶'}</span>
                    <span style={{ fontWeight: '500' }}>{test.title}</span>
                    <span style={{ fontSize: '12px', color: '#999' }}>({test.numberOfQuestions} Soru)</span>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                    <Button type="button" variant="secondary" size="small" onClick={() => setIsEditModalOpen(true)}>Düzenle</Button>
                    <Button type="button" variant="danger" size="small" onClick={handleDelete}>Sil</Button>
                </div>
            </div>

            {isExpanded && (
                <div style={{ borderLeft: '1px solid #eee' }}>
                    {isLoading ? (
                        <div style={{ padding: '10px', marginLeft: '20px', color: '#999' }}>Sorular yükleniyor...</div>
                    ) : (
                        <>
                            {questions?.map((question) => (
                                <QuestionTreeItem key={question.id} question={question} />
                            ))}

                            <div
                                onClick={() => setIsAddQuestionModalOpen(true)}
                                style={{
                                    padding: '10px',
                                    marginLeft: '20px',
                                    cursor: 'pointer',
                                    color: '#1976d2',
                                    fontSize: '13px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    borderBottom: '1px solid #f0f0f0',
                                    backgroundColor: '#fff'
                                }}
                            >
                                <span>+</span> Yeni Soru Ekle
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* Edit Modal */}
            <Modal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                title="Testi Düzenle"
            >
                <TestForm
                    initialValues={test}
                    onSubmit={handleUpdate}
                    isLoading={updateTest.isPending}
                    submitLabel="Değişiklikleri Kaydet"
                />
            </Modal>

            {/* Add Question Modal */}
            <Modal
                isOpen={isAddQuestionModalOpen}
                onClose={() => setIsAddQuestionModalOpen(false)}
                title="Yeni Soru Ekle"
            >
                <div style={{ marginBottom: '16px', padding: '12px', backgroundColor: '#e3f2fd', borderRadius: '4px', color: '#0d47a1', fontSize: '14px' }}>
                    <strong>Bilgi:</strong> Soru eklendikten sonra yapay zeka tarafından otomatik olarak analiz edilecek ve ipuçları oluşturulacaktır.
                </div>
                <QuestionForm
                    onSubmit={handleCreateQuestion}
                    isLoading={createQuestion.isPending}
                    submitLabel="Soruyu Kaydet"
                />
            </Modal>
        </div>
    );
};

export default TestTreeItem;
