import type { FC } from 'react';
import { DEFAULT_ORDER, ResumeBody, contactParts, type SectionCtx, type TemplateProps } from './shared';

/** Traditional centred header with ruled section titles. */
export const ClassicTemplate: FC<TemplateProps> = ({ data, accent }) => {
  const ctx: SectionCtx = {
    accent,
    headingClass: 'mb-2 border-b pb-1 text-[11px] font-bold uppercase tracking-[0.14em]',
    headingStyle: { color: accent, borderColor: accent },
  };
  const contacts = contactParts(data);

  return (
    <article className="px-12 py-10 font-serif text-slate-800">
      <header className="text-center">
        <h1 className="text-3xl font-bold tracking-tight" style={{ color: accent }}>
          {data.personal.fullName || 'Your Name'}
        </h1>
        {data.personal.headline && (
          <p className="mt-1 text-sm font-medium text-slate-600">{data.personal.headline}</p>
        )}
        {contacts.length > 0 && (
          <p className="mt-2 text-xs text-slate-500">{contacts.join(' • ')}</p>
        )}
      </header>

      <div className="mt-6">
        <ResumeBody data={data} ctx={ctx} order={DEFAULT_ORDER} />
      </div>
    </article>
  );
};
