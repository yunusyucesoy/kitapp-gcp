import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { profileApi } from '../api/profile.api';
import { useAuthStore } from '../store/authStore';
import type { UpdatePasswordRequest } from '../types/profile.types';

export const useMyProfile = () => {
    const patchUser = useAuthStore((s) => s.patchUser);
    return useQuery({
        queryKey: ['profile', 'me'],
        queryFn: async () => {
            const profile = await profileApi.getMe();
            // Side-effect: keep auth store in sync so sidebar greeting reflects
            // the latest server-side firstName/lastName/phoneNumber.
            patchUser({
                firstName: profile.firstName,
                lastName: profile.lastName,
                phoneNumber: profile.phoneNumber,
            });
            return profile;
        },
    });
};

export const useChangePassword = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: UpdatePasswordRequest) => profileApi.changePassword(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['profile', 'me'] });
        },
    });
};
