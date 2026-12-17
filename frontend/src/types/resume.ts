export interface PersonalInfo {
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
  github: string;
}

export interface EducationItem {
  id: string;
  school: string;
  degree: string;
  field: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  details: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  bullets: string[];
}

export interface ProjectItem {
  id: string;
  name: string;
  role: string;
  link: string;
  startDate: string;
  endDate: string;
  bullets: string[];
}

export interface SkillGroup {
  id: string;
  category: string;
  items: string[];
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
  link: string;
}

export interface LanguageItem {
  id: string;
  name: string;
  proficiency: string;
}

export interface ResumeData {
  personal: PersonalInfo;
  summary: string;
  education: EducationItem[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  skills: SkillGroup[];
  certifications: CertificationItem[];
  languages: LanguageItem[];
}

/** Dashboard list projection. */
export interface ResumeSummary {
  id: string;
  title: string;
  templateKey: string;
  fullName?: string | null;
  headline?: string | null;
  primary: boolean;
  createdAt: string;
  updatedAt: string;
}

/** Full resume document. */
export interface Resume {
  id: string;
  title: string;
  templateKey: string;
  data: ResumeData;
  primary: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateResumePayload {
  title: string;
  templateKey: string;
  data?: ResumeData;
}

/** Result of uploading and parsing an existing resume file. */
export interface ParsedResume {
  fileName: string | null;
  data: ResumeData;
  rawText: string;
  warnings: string[];
}

export interface UpdateResumePayload {
  title: string;
  templateKey: string;
  data: ResumeData;
}
