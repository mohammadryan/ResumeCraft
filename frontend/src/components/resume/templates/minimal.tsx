import type { FC } from 'react';
import { DEFAULT_ORDER, ResumeBody, contactParts, type SectionCtx, type TemplateProps } from './shared';

/** Whitespace-first layout: quiet headings, no rules, a single accent mark. */
export const MinimalTemplate: FC<TemplateProps> = ({ data, accent }) => {
  const ctx: SectionCtx = {
    accent,
    headingClass: 'mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-500',
  };
  const contacts = contactParts(data);

  return (
    <article className="px-14 py-14 font-sans text-slate-700">
      <div className="mb-8 h-1 w-16" style={{ backgroundColor: accent }} aria-hidden="true" />

      <header className="border-b border-slate-200 pb-5">
        <h1 className="text-2xl font-light tracking-wide text-slate-900">
          {data.personal.fullName || 'Your Name'}
        </h1>
        {data.personal.headline && (
          <p className="mt-1 text-sm font-medium" style={{ color: accent }}>
            {data.personal.headline}
          </p>
        )}
        {contacts.length > 0 && (
          <p className="mt-2 text-xs text-slate-500">{contacts.join('   ·   ')}</p>
        )}
      </header>

      <div className="mt-8">
        <ResumeBody data={data} ctx={ctx} order={DEFAULT_ORDER} />
      </div>
    </article>
  );
};
