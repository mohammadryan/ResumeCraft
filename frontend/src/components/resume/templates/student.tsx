import type { FC } from 'react';
import {
  ResumeBody,
  contactParts,
  type SectionCtx,
  type SectionKey,
  type TemplateProps,
} from './shared';

/** Early-career layout that leads with education and projects. */
const ORDER: SectionKey[] = [
  'summary',
  'education',
  'projects',
  'experience',
  'skills',
  'certifications',
  'languages',
];

export const StudentTemplate: FC<TemplateProps> = ({ data, accent }) => {
  const ctx: SectionCtx = {
    accent,
    headingClass: 'mb-2 text-[11px] font-bold uppercase tracking-[0.14em]',
    headingStyle: { color: accent },
  };
  const contacts = contactParts(data);

  return (
    <article className="px-12 py-10 font-sans text-slate-800">
      <header className="border-b-4 pb-4" style={{ borderColor: accent }}>
        <h1 className="text-3xl font-bold tracking-tight" style={{ color: accent }}>
          {data.personal.fullName || 'Your Name'}
        </h1>
        {data.personal.headline && (
          <p className="mt-1 text-sm font-medium text-slate-600">{data.personal.headline}</p>
        )}
        {contacts.length > 0 && (
          <p className="mt-2 text-xs text-slate-500">{contacts.join('   ·   ')}</p>
        )}
      </header>

      <div className="mt-6">
        <ResumeBody data={data} ctx={ctx} order={ORDER} />
      </div>
    </article>
  );
};
