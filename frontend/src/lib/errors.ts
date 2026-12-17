import axios from 'axios';
import type { ProblemDetail } from '@/types/api';

/** Extracts a human-readable message from any thrown value. */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ProblemDetail | undefined;
    if (data?.detail) return data.detail;
    if (data?.title) return data.title;
    if (error.code === 'ERR_NETWORK') {
      return 'Cannot reach the server. Please make sure the API is running.';
    }
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return 'Something went wrong. Please try again.';
}

/** Extracts RFC-7807 field errors (`{ field: message }`) when present. */
export function getFieldErrors(error: unknown): Record<string, string> {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ProblemDetail | undefined;
    return data?.errors ?? {};
  }
  return {};
}
