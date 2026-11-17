import { useQuery } from '@tanstack/react-query';
import { authApi } from '../api/auth.api';

/**
 * Cities listesi backend'de @Cacheable — pratik olarak değişmez.
 * Panel tarafında staleTime sınırsız, gcTime uzun: bir kez çekilince oturum boyu yeniden çekilmez.
 */
export const useCities = () =>
    useQuery({
        queryKey: ['cities'],
        queryFn: authApi.getCities,
        staleTime: Infinity,
        gcTime: 1000 * 60 * 60, // 1 saat
    });
