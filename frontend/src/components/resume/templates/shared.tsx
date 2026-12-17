import type { CSSProperties, FC, ReactNode } from 'react';
import type { ResumeData } from '@/types/resume';

/** Props every template component receives from ResumePreview. */
export interface TemplateProps {
  data: ResumeData;
  /** Accent colour resolved from the template metadata. */
  accent: string;
}

export type SectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'projects'
  | 'skills'
  | 'certifications'
  | 'languages';

export const DEFAULT_ORDER: SectionKey[] = [
  'summary',
  'experience',
  'education',
  'projects',
  'skills',
  'certifications',
  'languages',
];

export interface SectionCtx {
  accent: string;
  /** Class names applied to every section heading. */
  headingClass: string;
  /** Inline styles for section headings (colour, rules …). */
  headingStyle?: CSSProperties;
  /** Render skills as labelled chips instead of a comma separated list. */
  skillChips?: boolean;
}

export function dateRange(start: string, end: string, current?: boolean): string {
  const tail = current ? 'Present' : end;
  if (start && tail) return `${start} – ${tail}`;
  return start || tail || '';
}

export function contactParts(data: ResumeData): string[] {
  const { personal } = data;
  return [
    personal.email,
    personal.phone,
    personal.location,
    personal.website,
    personal.linkedin,
    personal.github,
  ].filter((value): value is string => Boolean(value && value.trim()));
}

function Heading({ children, ctx }: { children: ReactNode; ctx: SectionCtx }) {
  return (
    <h2 className={ctx.headingClass} style={ctx.headingStyle}>
      {children}
    </h2>
  );
}

interface SectionProps {
  data: ResumeData;
  ctx: SectionCtx;
}

const SummarySection: FC<SectionProps> = ({ data, ctx }) => {
  if (!data.summary.trim()) return null;
  return (
    <section>
      <Heading ctx={ctx}>Summary</Heading>
      <p className="text-sm leading-relaxed text-slate-700">{data.summary}</p>
    </section>
  );
};

const ExperienceSection: FC<SectionProps> = ({ data, ctx }) => {
  if (!data.experience.some((item) => item.company || item.role)) return null;
  return (
    <section>
      <Heading ctx={ctx}>Experience</Heading>
      <div className="space-y-3">
        {data.experience.map((item) => {
          const bullets = item.bullets.filter((bullet) => bullet.trim());
          return (
            <div key={item.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="text-sm font-semibold text-slate-900">
                  {item.role || 'Role'}
                  {item.company && <span className="font-normal text-slate-600"> · {item.company}</span>}
                </p>
                <p className="text-xs text-slate-500">
                  {dateRange(item.startDate, item.endDate, item.current)}
                </p>
              </div>
              {item.location && <p className="text-xs text-slate-500">{item.location}</p>}
              {bullets.length > 0 && (
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-700">
                  {bullets.map((bullet, index) => (
                    <li key={index}>{bullet}</li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

const EducationSection: FC<SectionProps> = ({ data, ctx }) => {
  if (!data.education.some((item) => item.school || item.degree)) return null;
  return (
    <section>
      <Heading ctx={ctx}>Education</Heading>
      <div className="space-y-2">
        {data.education.map((item) => (
          <div key={item.id}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <p className="text-sm font-semibold text-slate-900">
                {[item.degree, item.field].filter(Boolean).join(', ') || 'Degree'}
              </p>
              <p className="text-xs text-slate-500">
                {dateRange(item.startDate, item.endDate, item.current)}
              </p>
            </div>
            {(item.school || item.location) && (
              <p className="text-sm text-slate-700">
                {item.school}
                {item.school && item.location && <span className="text-slate-500"> · </span>}
                {item.location && <span className="text-slate-500">{item.location}</span>}
              </p>
            )}
            {item.details && <p className="mt-0.5 text-sm text-slate-600">{item.details}</p>}
          </div>
        ))}
      </div>
    </section>
  );
};

const ProjectsSection: FC<SectionProps> = ({ data, ctx }) => {
  if (!data.projects.some((item) => item.name)) return null;
  return (
    <section>
      <Heading ctx={ctx}>Projects</Heading>
      <div className="space-y-3">
        {data.projects.map((item) => {
          const bullets = item.bullets.filter((bullet) => bullet.trim());
          return (
            <div key={item.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="text-sm font-semibold text-slate-900">
                  {item.name || 'Project'}
                  {item.role && <span className="font-normal text-slate-600"> · {item.role}</span>}
                </p>
                <p className="text-xs text-slate-500">{dateRange(item.startDate, item.endDate)}</p>
              </div>
              {item.link && <p className="break-words text-xs text-slate-500">{item.link}</p>}
              {bullets.length > 0 && (
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-slate-700">
                  {bullets.map((bullet, index) => (
                    <li key={index}>{bullet}</li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};

const SkillsSection: FC<SectionProps> = ({ data, ctx }) => {
  const groups = data.skills.filter((group) => group.category || group.items.some(Boolean));
  if (groups.length === 0) return null;

  if (ctx.skillChips) {
    return (
      <section>
        <Heading ctx={ctx}>Skills</Heading>
        <div className="space-y-2">
          {groups.map((group) => (
            <div key={group.id}>
              {group.category && (
                <p className="text-xs font-semibold text-slate-800">{group.category}</p>
              )}
              <div className="mt-1 flex flex-wrap gap-1.5">
                {group.items
                  .filter(Boolean)
                  .map((skill, index) => (
                    <span
                      key={`${group.id}-${index}`}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section>
      <Heading ctx={ctx}>Skills</Heading>
      <ul className="space-y-1 text-sm text-slate-700">
        {groups.map((group) => (
          <li key={group.id}>
            {group.category && <span className="font-semibold text-slate-900">{group.category}: </span>}
            {group.items.filter(Boolean).join(', ')}
          </li>
        ))}
      </ul>
    </section>
  );
};

const CertificationsSection: FC<SectionProps> = ({ data, ctx }) => {
  if (!data.certifications.some((item) => item.name)) return null;
  return (
    <section>
      <Heading ctx={ctx}>Certifications</Heading>
      <ul className="space-y-1 text-sm text-slate-700">
        {data.certifications.map((item) => (
          <li key={item.id} className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span>
              <span className="font-semibold text-slate-900">{item.name}</span>
              {item.issuer && <span className="text-slate-600"> · {item.issuer}</span>}
            </span>
            {item.date && <span className="text-xs text-slate-500">{item.date}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
};

const LanguagesSection: FC<SectionProps> = ({ data, ctx }) => {
  if (!data.languages.some((item) => item.name)) return null;
  return (
    <section>
      <Heading ctx={ctx}>Languages</Heading>
      <ul className="space-y-1 text-sm text-slate-700">
        {data.languages.map((item) => (
          <li key={item.id}>
            <span className="font-semibold text-slate-900">{item.name}</span>
            {item.proficiency && <span className="text-slate-600"> — {item.proficiency}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
};

const SECTION_COMPONENTS: Record<SectionKey, FC<SectionProps>> = {
  summary: SummarySection,
  experience: ExperienceSection,
  education: EducationSection,
  projects: ProjectsSection,
  skills: SkillsSection,
  certifications: CertificationsSection,
  languages: LanguagesSection,
};

/** Renders the requested sections in order; empty sections render nothing. */
export function ResumeBody({
  data,
  ctx,
  order,
}: {
  data: ResumeData;
  ctx: SectionCtx;
  order: SectionKey[];
}) {
  return (
    <div className="space-y-4">
      {order.map((key) => {
        const Section = SECTION_COMPONENTS[key];
        return <Section key={key} data={data} ctx={ctx} />;
      })}
    </div>
  );
}
