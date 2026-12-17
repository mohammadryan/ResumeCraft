import { api } from '@/lib/http';
import type { ParsedResume } from '@/types/resume';

export const importApi = {
  /** Uploads a PDF/DOCX file (max 5 MB) and returns the structured result. */
  upload: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    // The browser sets the multipart boundary automatically for FormData.
    return api.post<ParsedResume>('/resumes/import', formData).then((r) => r.data);
  },

  /** Re-runs structuring on text the user has edited. */
  parseText: (text: string) =>
    api.post<ParsedResume>('/resumes/import/text', { text }).then((r) => r.data),
};
