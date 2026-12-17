import type {
  CertificationItem,
  EducationItem,
  ExperienceItem,
  LanguageItem,
  PersonalInfo,
  ProjectItem,
  ResumeData,
  SkillGroup,
} from '@/types/resume';

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `id-${Math.random().toString(36).slice(2)}-${Date.now()}`;
}

export const emptyPersonal = (): PersonalInfo => ({
  fullName: '',
  headline: '',
  email: '',
  phone: '',
  location: '',
  website: '',
  linkedin: '',
  github: '',
});

export const newEducation = (): EducationItem => ({
  id: newId(),
  school: '',
  degree: '',
  field: '',
  location: '',
  startDate: '',
  endDate: '',
  current: false,
  details: '',
});

export const newExperience = (): ExperienceItem => ({
  id: newId(),
  company: '',
  role: '',
  location: '',
  startDate: '',
  endDate: '',
  current: false,
  bullets: [''],
});

export const newProject = (): ProjectItem => ({
  id: newId(),
  name: '',
  role: '',
  link: '',
  startDate: '',
  endDate: '',
  bullets: [''],
});

export const newSkillGroup = (): SkillGroup => ({
  id: newId(),
  category: '',
  items: [''],
});

export const newCertification = (): CertificationItem => ({
  id: newId(),
  name: '',
  issuer: '',
  date: '',
  link: '',
});

export const newLanguage = (): LanguageItem => ({
  id: newId(),
  name: '',
  proficiency: '',
});

export const emptyResumeData = (): ResumeData => ({
  personal: emptyPersonal(),
  summary: '',
  education: [],
  experience: [],
  projects: [],
  skills: [],
  certifications: [],
  languages: [],
});

export interface TemplateMeta {
  key: string;
  name: string;
  description: string;
  /** Accent colour used by the live preview. */
  accent: string;
}

export const TEMPLATES: TemplateMeta[] = [
  {
    key: 'classic',
    name: 'Classic',
    description: 'Traditional single-column layout trusted by recruiters.',
    accent: '#1E3A8A',
  },
  {
    key: 'modern',
    name: 'Modern',
    description: 'Bold header with a blue accent bar.',
    accent: '#2563EB',
  },
  {
    key: 'minimal',
    name: 'Minimal',
    description: 'Whitespace-first layout that keeps the focus on content.',
    accent: '#334155',
  },
  {
    key: 'creative',
    name: 'Creative',
    description: 'Distinct sidebar for skills and contact details.',
    accent: '#0EA5E9',
  },
  {
    key: 'student',
    name: 'Student / Fresher',
    description: 'Leads with education and projects for early-career candidates.',
    accent: '#059669',
  },
];

export const DEFAULT_TEMPLATE_KEY = TEMPLATES[0].key;

export function templateMeta(key: string): TemplateMeta {
  return TEMPLATES.find((template) => template.key === key) ?? TEMPLATES[0];
}

/** Defensive normalisation for documents coming from the API. */
export function normalizeResumeData(input: Partial<ResumeData> | null | undefined): ResumeData {
  const base = emptyResumeData();
  if (!input) return base;
  return {
    personal: { ...base.personal, ...(input.personal ?? {}) },
    summary: input.summary ?? '',
    education: input.education ?? [],
    experience: input.experience ?? [],
    projects: input.projects ?? [],
    skills: input.skills ?? [],
    certifications: input.certifications ?? [],
    languages: input.languages ?? [],
  };
}
