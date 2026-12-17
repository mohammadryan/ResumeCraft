import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { AuthResponse } from '@/types/api';

const baseURL = `${import.meta.env.VITE_API_BASE_URL ?? ''}/api`;

export const api = axios.create({
  baseURL,
  withCredentials: true,
});

let accessToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function getAccessToken(): string | null {
  return accessToken;
}

/** Called when the session can no longer be restored (e.g. refresh token expired). */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }
  return config;
});

// Shared in-flight refresh so concurrent 401s trigger a single rotation.
let refreshRequest: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const response = await axios.post<AuthResponse>(
    `${baseURL}/auth/refresh`,
    {},
    { withCredentials: true },
  );
  accessToken = response.data.accessToken;
  return response.data.accessToken;
}

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const status = error.response?.status;
    const url = original?.url ?? '';
    const isAuthEndpoint = url.includes('/auth/');

    if (status === 401 && original && !original._retry && !isAuthEndpoint) {
      original._retry = true;
      try {
        if (!refreshRequest) {
          refreshRequest = refreshAccessToken().finally(() => {
            refreshRequest = null;
          });
        }
        const token = await refreshRequest;
        original.headers.set('Authorization', `Bearer ${token}`);
        return api(original);
      } catch {
        accessToken = null;
        unauthorizedHandler?.();
        return Promise.reject(error);
      }
    }

    return Promise.reject(error);
  },
);
