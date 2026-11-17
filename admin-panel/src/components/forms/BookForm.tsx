import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import Button from '../common/Button';
import { zodResolver } from '@hookform/resolvers/zod';
import { bookSchema, type BookSchema } from '../../validations/book.schema';
import { ExamType, GradeLevel, LessonType } from '../../types/enums';
import { AuthenticatedImage } from '../common/AuthenticatedImage';
import { usePublishers } from '../../hooks/usePublishers';

interface BookFormProps {
    initialValues?: Partial<BookSchema> & { id?: number; coverImageUrl?: string };
    /**
     * Submit handler. The optional `coverFile` is the user's freshly picked
     * cover image — parent is responsible for create/update of the book and
     * for calling `useUploadBookCover` afterwards (the dedicated multipart
     * endpoint POST /books/{bookId}/cover requires the bookId).
     */
    onSubmit: (data: BookSchema, coverFile?: File) => void;
    isLoading?: boolean;
    submitLabel?: string;
    isEditMode?: boolean;
}

const BookForm: React.FC<BookFormProps> = ({
    initialValues,
    onSubmit,
    isLoading = false,
    submitLabel = 'Kaydet',
    isEditMode = false,
}) => {
    const [coverFile, setCoverFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        watch,
        formState: { errors },
    } = useForm<BookSchema>({
        resolver: zodResolver(bookSchema),
        defaultValues: {
            paid: false,
            ...initialValues,
        },
    });

    const isPaid = watch('paid');
    const { data: publishers } = usePublishers();
    const initialBookId = initialValues?.id;

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setCoverFile(file);
        const objectUrl = URL.createObjectURL(file);
        setPreviewUrl((old) => {
            if (old) URL.revokeObjectURL(old);
            return objectUrl;
        });
    };

    useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
    }, [previewUrl]);

    const submit = handleSubmit((data) => {
        onSubmit(data, coverFile ?? undefined);
    });

    return (
        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Kitap Başlığı</label>
                <input
                    {...register('title')}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
                {errors.title && <span style={{ color: 'red', fontSize: '12px' }}>{errors.title.message}</span>}
            </div>

            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Yayınevi</label>
                <select
                    {...register('publisherId', { valueAsNumber: true })}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd', marginBottom: '8px' }}
                >
                    <option value="">Yayınevi Seçiniz</option>
                    {publishers?.map((pub) => (
                        <option key={pub.id} value={pub.id}>{pub.name}</option>
                    ))}
                </select>
                {errors.publisherId && <span style={{ color: 'red', fontSize: '12px', display: 'block' }}>{errors.publisherId.message}</span>}

                <input
                    {...register('publisher')}
                    placeholder="Veya yeni yayınevi adı giriniz (Opsiyonel)"
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd', marginTop: '4px' }}
                />
                {errors.publisher && <span style={{ color: 'red', fontSize: '12px' }}>{errors.publisher.message}</span>}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Sınıf Seviyesi</label>
                    <select
                        {...register('gradeLevel')}
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    >
                        <option value="">Seçiniz</option>
                        {Object.values(GradeLevel).map((level) => (
                            <option key={level} value={level}>{level}</option>
                        ))}
                    </select>
                    {errors.gradeLevel && <span style={{ color: 'red', fontSize: '12px' }}>{errors.gradeLevel.message}</span>}
                </div>

                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Sınav Türü</label>
                    <select
                        {...register('examType')}
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    >
                        <option value="">Seçiniz</option>
                        {Object.values(ExamType).map((type) => (
                            <option key={type} value={type}>{type}</option>
                        ))}
                    </select>
                    {errors.examType && <span style={{ color: 'red', fontSize: '12px' }}>{errors.examType.message}</span>}
                </div>

                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Ders Türü</label>
                    <select
                        {...register('lessonType')}
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    >
                        <option value="">Seçiniz</option>
                        {Object.values(LessonType).map((type) => (
                            <option key={type} value={type}>{type}</option>
                        ))}
                    </select>
                    {errors.lessonType && <span style={{ color: 'red', fontSize: '12px' }}>{errors.lessonType.message}</span>}
                </div>
            </div>

            <div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input type="checkbox" {...register('paid')} />
                    Ücretli Kitap
                </label>
            </div>

            {isPaid && (
                <div>
                    <label style={{ display: 'block', marginBottom: '4px' }}>Fiyat (TL)</label>
                    <input
                        type="number"
                        step="0.01"
                        {...register('price', { valueAsNumber: true })}
                        style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                    />
                    {errors.price && <span style={{ color: 'red', fontSize: '12px' }}>{errors.price.message}</span>}
                </div>
            )}

            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>Açıklama</label>
                <textarea
                    {...register('description')}
                    rows={4}
                    style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
            </div>

            <div>
                <label style={{ display: 'block', marginBottom: '4px' }}>
                    Kapak Görseli{' '}
                    <span style={{ color: '#999', fontSize: '12px', fontWeight: 'normal' }}>
                        ({isEditMode
                            ? coverFile
                                ? 'Kaydet ile yeni kapak yüklenecek'
                                : 'Yeni dosya seçmezsen mevcut kapak korunur'
                            : 'Önce kitap bilgileri kaydedilir, ardından kapak yüklenir'})
                    </span>
                </label>
                <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                    onChange={handleFileChange}
                />

                {previewUrl ? (
                    <div style={{ marginTop: '8px' }}>
                        <AuthenticatedImage
                            src={previewUrl}
                            alt="Kapak Önizleme"
                            style={{ height: '100px', objectFit: 'contain', border: '1px solid #eee' }}
                        />
                    </div>
                ) : initialBookId ? (
                    <div style={{ marginTop: '8px' }}>
                        <AuthenticatedImage
                            entityType="book-cover"
                            entityId={initialBookId}
                            alt="Mevcut Kapak"
                            style={{ height: '100px', objectFit: 'contain', border: '1px solid #eee' }}
                        />
                    </div>
                ) : null}
            </div>

            <div style={{ display: 'flex', gap: '16px', marginTop: '16px' }}>
                <Button type="submit" variant="primary" size="large" disabled={isLoading} style={{ flex: 1 }}>
                    {isLoading ? 'Kaydediliyor...' : submitLabel}
                </Button>
                {isEditMode && initialValues?.id && (
                    <Button type="button" variant="primary" size="medium" onClick={() => window.location.href = `/books/${initialValues.id}/access-codes`}>
                        Erişim Kodları
                    </Button>
                )}
            </div>
        </form>
    );
};

export default BookForm;
