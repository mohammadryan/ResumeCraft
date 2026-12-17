/** Whether AI features are available on this server, and which model backs them. */
export interface AiStatus {
  configured: boolean;
  model: string;
}

/** A single before/after suggestion the user can accept, edit or reject. */
export interface AiSuggestion {
  original: string;
  suggestion: string;
  notes: string[];
}

export interface SkillGroupSuggestion {
  category: string;
  items: string[];
}

export interface SkillSuggestionResponse {
  groups: SkillGroupSuggestion[];
  notes: string[];
}

/** Result of matching the resume against a job description. */
export interface TailorResult {
  score: number;
  missingKeywords: string[];
  reasons: string[];
  summarySuggestion: string | null;
  skillGroups: SkillGroupSuggestion[];
  notes: string[];
}

export interface RewriteBulletPayload {
  bullet: string;
  role?: string;
  company?: string;
  jobDescription?: string;
}
