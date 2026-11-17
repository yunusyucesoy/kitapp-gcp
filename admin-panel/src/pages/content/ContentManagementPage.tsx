import React, { useState } from 'react';
import { useBooks, useCreateBook, useUploadBookCover } from '../../hooks/useBooks';
import BookTreeItem from './components/BookTreeItem';
import { Modal } from '../../components/common/Modal';
import BookForm from '../../components/forms/BookForm';
import type { BookSchema } from '../../validations/book.schema';

const ContentManagementPage: React.FC = () => {
    const [isAddBookModalOpen, setIsAddBookModalOpen] = useState(false);
    const { data: booksData, isLoading } = useBooks({ page: 0, size: 100 });
    const createBook = useCreateBook();
    const uploadBookCover = useUploadBookCover();

    const handleCreateBook = async (data: BookSchema, coverFile?: File) => {
        try {
            const created = await createBook.mutateAsync(data as any);
            // Backend `addBook` returns the BookResponse with the new book id;
            // upload the freshly picked cover via the dedicated endpoint.
            if (coverFile && created?.id) {
                try {
                    await uploadBookCover.mutateAsync({ bookId: created.id, file: coverFile });
                } catch (uploadError) {
                    console.error('Cover upload failed', uploadError);
                    alert(
                        'Kitap oluşturuldu ancak kapak yüklenirken bir hata oluştu. Düzenle ekranından tekrar deneyebilirsiniz.',
                    );
                }
            }
            setIsAddBookModalOpen(false);
        } catch (error) {
            console.error('Failed to create book', error);
            alert('Kitap oluşturulurken bir hata oluştu.');
        }
    };

    return (
        <div style={{ padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h2>İçerik Yönetimi</h2>
            </div>

            <div style={{ backgroundColor: '#fff', borderRadius: '8px', boxShadow: '0 1px 3px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                {isLoading ? (
                    <div style={{ padding: '20px', textAlign: 'center' }}>Yükleniyor...</div>
                ) : (
                    <div>
                        {booksData?.content.map((book) => (
                            <BookTreeItem key={book.id} book={book} />
                        ))}

                        {/* Add Book Button at the bottom */}
                        <div
                            onClick={() => setIsAddBookModalOpen(true)}
                            style={{
                                padding: '16px',
                                borderTop: '1px solid #eee',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: '#1976d2',
                                fontWeight: 'bold',
                                backgroundColor: '#f5f5f5'
                            }}
                        >
                            + Yeni Kitap Ekle
                        </div>
                    </div>
                )}
            </div>

            <Modal
                isOpen={isAddBookModalOpen}
                onClose={() => setIsAddBookModalOpen(false)}
                title="Yeni Kitap Ekle"
            >
                <BookForm
                    onSubmit={handleCreateBook}
                    isLoading={createBook.isPending || uploadBookCover.isPending}
                    submitLabel="Kitabı Kaydet"
                />
            </Modal>
        </div>
    );
};

export default ContentManagementPage;
