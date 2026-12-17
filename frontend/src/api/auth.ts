import { api } from '@/lib/http';
import type { AuthResponse, LoginPayload, SignupPayload, User } from '@/types/api';

export const authApi = {
  signup: (payload: SignupPayload) =>
    api.post<AuthResponse>('/auth/signup', payload).then((r) => r.data),

  login: (payload: LoginPayload) =>
    api.post<AuthResponse>('/auth/login', payload).then((r) => r.data),

  refresh: () => api.post<AuthResponse>('/auth/refresh').then((r) => r.data),

  logout: () => api.post<void>('/auth/logout').then(() => undefined),

  me: () => api.get<User>('/auth/me').then((r) => r.data),
};
