import { api } from '@/lib/http';
import type {
  CreateResumePayload,
  Resume,
  ResumeSummary,
  UpdateResumePayload,
} from '@/types/resume';

export const resumeApi = {
  list: () => api.get<ResumeSummary[]>('/resumes').then((r) => r.data),

  get: (id: string) => api.get<Resume>(`/resumes/${id}`).then((r) => r.data),

  create: (payload: CreateResumePayload) =>
    api.post<Resume>('/resumes', payload).then((r) => r.data),

  update: (id: string, payload: UpdateResumePayload) =>
    api.put<Resume>(`/resumes/${id}`, payload).then((r) => r.data),

  rename: (id: string, title: string) =>
    api.patch<Resume>(`/resumes/${id}`, { title }).then((r) => r.data),

  duplicate: (id: string) => api.post<Resume>(`/resumes/${id}/duplicate`).then((r) => r.data),

  remove: (id: string) => api.delete<void>(`/resumes/${id}`).then(() => undefined),
};
