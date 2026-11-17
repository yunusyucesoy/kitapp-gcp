import React, { useState, useEffect } from 'react';

interface ImagePreviewProps {
    file?: File | null;
    currentImageUrl?: string | null;
    alt: string;
    style?: React.CSSProperties;
    className?: string;
}

export const ImagePreview: React.FC<ImagePreviewProps> = ({
    file,
    currentImageUrl,
    alt,
    style,
    className
}) => {
    const [preview, setPreview] = useState<string | null>(null);

    useEffect(() => {
        if (!file) {
            setPreview(null);
            return;
        }

        const objectUrl = URL.createObjectURL(file);
        setPreview(objectUrl);

        return () => URL.revokeObjectURL(objectUrl);
    }, [file]);

    // If a new file is selected, show its preview
    if (preview) {
        return <img src={preview} alt={alt} style={style} className={className} />;
    }

    // If no new file, but there is a current image (edit mode), show it
    // We assume currentImageUrl is handled by AuthenticatedImage in parent or passed as full URL/component
    // But here we are just returning an img tag. 
    // Ideally, for currentImageUrl we should use AuthenticatedImage if it's a protected resource.
    // However, ImagePreview is often used inside a form where we might want to show "No image selected" if nothing is there.

    if (currentImageUrl) {
        // If the parent passes a URL, we display it. 
        // Note: If this URL requires auth, this simple img tag might fail. 
        // The parent should probably use AuthenticatedImage for existing images and this component for File previews.
        // OR we can import AuthenticatedImage here.
        // Let's keep it simple: This component is primarily for FILE preview.
        // But for convenience, if file is null but currentImageUrl exists, we render it.
        // Let's return null here and let parent handle existing image with AuthenticatedImage?
        // Or better, let's just render standard img and assume parent handles auth or public url if needed.
        // Actually, for consistency, let's use AuthenticatedImage if we can import it.
        // But to avoid circular deps or complexity, let's just return null if no file, 
        // and let the parent decide how to show the existing image.
        // WAIT, the requirement says: "preview: URL.createObjectURL(file) ile seçilen dosyayı önizle"
        // So this component specifically handles the File object.
        return null;
    }

    return <div style={{ ...style, backgroundColor: '#f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>Görsel Seçilmedi</div>;
};
