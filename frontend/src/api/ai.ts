import { api } from '@/lib/http';
import type {
  AiStatus,
  AiSuggestion,
  RewriteBulletPayload,
  SkillSuggestionResponse,
  TailorResult,
} from '@/types/ai';
import type { ResumeData } from '@/types/resume';

export const aiApi = {
  status: () => api.get<AiStatus>('/ai/status').then((r) => r.data),

  rewriteBullet: (payload: RewriteBulletPayload) =>
    api.post<AiSuggestion>('/ai/rewrite-bullet', payload).then((r) => r.data),

  summary: (data: ResumeData, jobDescription?: string) =>
    api.post<AiSuggestion>('/ai/summary', { data, jobDescription }).then((r) => r.data),

  skills: (data: ResumeData, jobDescription?: string) =>
    api.post<SkillSuggestionResponse>('/ai/skills', { data, jobDescription }).then((r) => r.data),

  tailor: (data: ResumeData, jobDescription: string) =>
    api.post<TailorResult>('/ai/tailor', { data, jobDescription }).then((r) => r.data),
};

// The status is stable for a session, so fetch it once and share the result.
let statusRequest: Promise<AiStatus> | null = null;

export function fetchAiStatus(): Promise<AiStatus> {
  if (!statusRequest) {
    statusRequest = aiApi.status().catch(() => {
      // Allow a later retry if the server was momentarily unreachable.
      statusRequest = null;
      return { configured: false, model: '' } satisfies AiStatus;
    });
  }
  return statusRequest;
}
