import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { imageEndpointFor, type ImageEntityType } from '../../api/images.api';

type Props = {
    alt: string;
    className?: string;
    style?: React.CSSProperties;
} & (
    | {
          /** Render via entity-id endpoint (preferred — backend resolves storage path). */
          entityType: ImageEntityType;
          entityId: number;
          src?: never;
      }
    | {
          /** Render from blob URL (file picker preview) or absolute http URL. */
          src: string | null | undefined;
          entityType?: never;
          entityId?: never;
      }
);

export const AuthenticatedImage = (props: Props) => {
    const { alt, className, style } = props;
    const [blobUrl, setBlobUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const isEntityMode = 'entityType' in props && props.entityType !== undefined;
    const endpointPath = isEntityMode
        ? imageEndpointFor(props.entityType!, props.entityId!)
        : null;
    const rawSrc = isEntityMode ? null : props.src ?? null;

    useEffect(() => {
        let objectUrl: string | null = null;

        const loadImage = async () => {
            try {
                setLoading(true);
                setError(false);

                if (endpointPath) {
                    const response = await api.get(endpointPath, { responseType: 'blob' });
                    objectUrl = URL.createObjectURL(response.data);
                    setBlobUrl(objectUrl);
                    return;
                }

                if (!rawSrc) {
                    setError(true);
                    return;
                }

                if (typeof rawSrc !== 'string') {
                    console.error('AuthenticatedImage: src is not a string:', rawSrc);
                    setError(true);
                    return;
                }

                if (rawSrc.startsWith('blob:') || rawSrc.startsWith('http')) {
                    setBlobUrl(rawSrc);
                    return;
                }

                console.warn(
                    'AuthenticatedImage: opaque storage path passed via src — use entityType/entityId instead:',
                    rawSrc,
                );
                setError(true);
            } catch (err) {
                console.error('Image load error:', err);
                setError(true);
            } finally {
                setLoading(false);
            }
        };

        loadImage();

        return () => {
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [endpointPath, rawSrc]);

    if (loading)
        return (
            <div
                className={className}
                style={{
                    ...style,
                    background: '#f0f0f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#999',
                    fontSize: '12px',
                }}
            >
                Yükleniyor...
            </div>
        );
    if (error || !blobUrl)
        return (
            <div
                className={className}
                style={{
                    ...style,
                    background: '#f0f0f0',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#999',
                    fontSize: '12px',
                }}
            >
                Görsel Yok
            </div>
        );

    return <img src={blobUrl} alt={alt} className={className} style={style} />;
};
