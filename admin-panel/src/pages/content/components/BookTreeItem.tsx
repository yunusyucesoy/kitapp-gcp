import React, { useState } from 'react';
import type { BookAdminListResponse } from '../../../types/book.types';
import { useTopicsByBook, useCreateTopic } from '../../../hooks/useTopics';
import { useUpdateBook, useDeleteBook, useUploadBookCover } from '../../../hooks/useBooks';
import { Modal } from '../../../components/common/Modal';
import Button from '../../../components/common/Button';
import BookForm from '../../../components/forms/BookForm';
import TopicForm from '../../../components/forms/TopicForm';
import TopicTreeItem from './TopicTreeItem';
import { AuthenticatedImage } from '../../../components/common/AuthenticatedImage';
import type { BookSchema } from '../../../validations/book.schema';

interface BookTreeItemProps {
    book: BookAdminListResponse;
}

const BookTreeItem: React.FC<BookTreeItemProps> = ({ book }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [isAddTopicModalOpen, setIsAddTopicModalOpen] = useState(false);

    const { data: topics, isLoading } = useTopicsByBook(isExpanded ? book.id : null);

    const updateBook = useUpdateBook();
    const deleteBook = useDeleteBook();
    const createTopic = useCreateTopic();
    const uploadBookCover = useUploadBookCover();

    const handleUpdate = async (data: BookSchema, coverFile?: File) => {
        try {
            await updateBook.mutateAsync({ id: book.id, data: data as any });
            if (coverFile) {
                try {
                    await uploadBookCover.mutateAsync({ bookId: book.id, file: coverFile });
                } catch (uploadError) {
                    console.error('Cover upload failed', uploadError);
                    alert(
                        'Kitap bilgileri güncellendi ancak yeni kapak yüklenirken bir hata oluştu.',
                    );
                }
            }
            setIsEditModalOpen(false);
        } catch (error) {
            console.error('Failed to update book', error);
            alert('Kitap güncellenirken bir hata oluştu.');
        }
    };

    const handleDelete = async () => {
        if (window.confirm('Bu kitabı silmek istediğinize emin misiniz?')) {
            await deleteBook.mutateAsync(book.id);
        }
    };

    const handleCreateTopic = async (data: any) => {
        try {
            await createTopic.mutateAsync({ bookId: book.id, data });
            setIsAddTopicModalOpen(false);
            if (!isExpanded) setIsExpanded(true);
        } catch (error) {
            console.error('Failed to create topic', error);
            alert('Konu oluşturulurken bir hata oluştu.');
        }
    };

    return (
        <div style={{ borderBottom: '1px solid #eee' }}>
            <div style={{
                padding: '16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#fff',
                borderLeft: '6px solid #0288d1'
            }}>
                <div
                    onClick={() => setIsExpanded(!isExpanded)}
                    style={{ display: 'flex', alignItems: 'center', gap: '16px', cursor: 'pointer', flex: 1 }}
                >
                    <span style={{ fontSize: '14px', color: '#666' }}>{isExpanded ? '▼' : '▶'}</span>
                    <div style={{ width: '40px', height: '60px', border: '1px solid #eee', borderRadius: '4px', overflow: 'hidden' }}>
                        <AuthenticatedImage
                            entityType="book-cover"
                            entityId={book.id}
                            alt={book.title}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                    </div>
                    <div>
                        <h3 style={{ margin: '0 0 4px 0', fontSize: '1.1rem' }}>{book.title}</h3>
                        <div style={{ fontSize: '12px', color: '#666' }}>
                            {book.examType} • {book.lessonType} • {book.gradeLevel}
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                    <Button type="button" variant="secondary" size="small" onClick={() => setIsEditModalOpen(true)}>Düzenle</Button>
                    <Button type="button" variant="danger" size="small" onClick={handleDelete}>Sil</Button>
                </div>
            </div>

            {isExpanded && (
                <div style={{ backgroundColor: '#f5f5f5' }}>
                    {isLoading ? (
                        <div style={{ padding: '20px', marginLeft: '20px', color: '#666' }}>Konular yükleniyor...</div>
                    ) : (
                        <>
                            {topics?.map((topic) => (
                                <TopicTreeItem key={topic.id} topic={topic} />
                            ))}

                            <div
                                onClick={() => setIsAddTopicModalOpen(true)}
                                style={{
                                    padding: '16px',
                                    marginLeft: '20px',
                                    cursor: 'pointer',
                                    color: '#1976d2',
                                    fontSize: '15px',
                                    fontWeight: 'bold',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    backgroundColor: '#fff',
                                    borderBottom: '1px solid #eee'
                                }}
                            >
                                <span style={{ fontSize: '18px' }}>+</span> Yeni Konu Ekle
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* Edit Modal */}
            <Modal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                title="Kitabı Düzenle"
            >
                <BookForm
                    initialValues={{
                        id: book.id,
                        title: book.title,
                        publisher: book.publisher ?? undefined,
                        publisherId: book.publisherId ?? undefined,
                        coverImageUrl: book.coverImageUrl ?? undefined,
                        paid: book.paid,
                        gradeLevel: book.gradeLevel,
                        examType: book.examType,
                        lessonType: book.lessonType,
                        price: book.price ?? undefined,
                        description: book.description ?? undefined,
                    }}
                    onSubmit={handleUpdate}
                    isLoading={updateBook.isPending || uploadBookCover.isPending}
                    submitLabel="Değişiklikleri Kaydet"
                    isEditMode
                />
            </Modal>

            {/* Add Topic Modal */}
            <Modal
                isOpen={isAddTopicModalOpen}
                onClose={() => setIsAddTopicModalOpen(false)}
                title="Yeni Konu Ekle"
            >
                <TopicForm
                    onSubmit={handleCreateTopic}
                    isLoading={createTopic.isPending}
                    submitLabel="Konuyu Kaydet"
                />
            </Modal>
        </div>
    );
};

export default BookTreeItem;
