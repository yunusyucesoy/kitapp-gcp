import React, { useState } from 'react';
import type { TopicResponse } from '../../../types/topic.types';
import { useTestsByTopic, useCreateTest } from '../../../hooks/useTests';
import { useUpdateTopic, useDeleteTopic } from '../../../hooks/useTopics';
import { Modal } from '../../../components/common/Modal';
import Button from '../../../components/common/Button';
import TopicForm from '../../../components/forms/TopicForm';
import TestForm from '../../../components/forms/TestForm';
import TestTreeItem from './TestTreeItem';

interface TopicTreeItemProps {
    topic: TopicResponse;
}

const TopicTreeItem: React.FC<TopicTreeItemProps> = ({ topic }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isAddTestModalOpen, setIsAddTestModalOpen] = useState(false);

    const { data: tests, isLoading } = useTestsByTopic(isExpanded ? topic.id : null);

    const updateTopic = useUpdateTopic();
    const deleteTopic = useDeleteTopic();
    const createTest = useCreateTest();

    const handleUpdate = async (data: any) => {
        try {
            await updateTopic.mutateAsync({ id: topic.id, data });
            setIsEditModalOpen(false);
        } catch (error) {
            console.error('Failed to update topic', error);
            alert('Konu güncellenirken bir hata oluştu.');
        }
    };

    const handleDelete = async () => {
        if (window.confirm('Bu konuyu silmek istediğinize emin misiniz?')) {
            await deleteTopic.mutateAsync(topic.id);
        }
    };

    const handleCreateTest = async (data: any) => {
        try {
            await createTest.mutateAsync({ topicId: topic.id, data });
            setIsAddTestModalOpen(false);
            if (!isExpanded) setIsExpanded(true);
        } catch (error) {
            console.error('Failed to create test', error);
            alert('Test oluşturulurken bir hata oluştu.');
        }
    };

    return (
        <div style={{ marginLeft: '20px' }}>
            <div style={{
                padding: '12px 16px',
                borderBottom: '1px solid #eee',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#fff',
                borderLeft: '4px solid #4fc3f7'
            }}>
                <div
                    onClick={() => setIsExpanded(!isExpanded)}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', flex: 1 }}
                >
                    <span style={{ fontSize: '12px', color: '#666' }}>{isExpanded ? '▼' : '▶'}</span>
                    <span style={{ fontWeight: '600', fontSize: '1.05rem' }}>{topic.title}</span>
                    <span style={{ fontSize: '12px', color: '#999' }}>({topic.numberOfTests} Test)</span>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                    <Button type="button" variant="secondary" size="small" onClick={() => setIsEditModalOpen(true)}>Düzenle</Button>
                    <Button type="button" variant="danger" size="small" onClick={handleDelete}>Sil</Button>
                </div>
            </div>

            {isExpanded && (
                <div style={{ borderLeft: '1px solid #eee' }}>
                    {isLoading ? (
                        <div style={{ padding: '10px', marginLeft: '20px', color: '#999' }}>Testler yükleniyor...</div>
                    ) : (
                        <>
                            {tests?.map((test) => (
                                <TestTreeItem key={test.id} test={test} />
                            ))}

                            <div
                                onClick={() => setIsAddTestModalOpen(true)}
                                style={{
                                    padding: '12px',
                                    marginLeft: '20px',
                                    cursor: 'pointer',
                                    color: '#1976d2',
                                    fontSize: '14px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    borderBottom: '1px solid #f0f0f0',
                                    backgroundColor: '#f9f9f9'
                                }}
                            >
                                <span>+</span> Yeni Test Ekle
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* Edit Modal */}
            <Modal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                title="Konuyu Düzenle"
            >
                <TopicForm
                    initialValues={topic}
                    onSubmit={handleUpdate}
                    isLoading={updateTopic.isPending}
                    submitLabel="Değişiklikleri Kaydet"
                />
            </Modal>

            {/* Add Test Modal */}
            <Modal
                isOpen={isAddTestModalOpen}
                onClose={() => setIsAddTestModalOpen(false)}
                title="Yeni Test Ekle"
            >
                <TestForm
                    onSubmit={handleCreateTest}
                    isLoading={createTest.isPending}
                    submitLabel="Testi Kaydet"
                />
            </Modal>
        </div>
    );
};

export default TopicTreeItem;
