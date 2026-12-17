import { api } from '@/lib/http';
import type { User } from '@/types/api';

export const accountApi = {
  get: () => api.get<User>('/account').then((r) => r.data),

  updateProfile: (displayName: string) =>
    api.patch<User>('/account', { displayName }).then((r) => r.data),

  changePassword: (currentPassword: string, newPassword: string) =>
    api.post<void>('/account/password', { currentPassword, newPassword }).then(() => undefined),

  deleteAccount: () => api.delete<void>('/account').then(() => undefined),
};
