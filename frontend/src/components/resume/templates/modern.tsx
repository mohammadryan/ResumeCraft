import type { FC } from 'react';
import { DEFAULT_ORDER, ResumeBody, contactParts, type SectionCtx, type TemplateProps } from './shared';

/** Bold full-width colour band with accent-barred section titles. */
export const ModernTemplate: FC<TemplateProps> = ({ data, accent }) => {
  const ctx: SectionCtx = {
    accent,
    headingClass: 'mb-2 border-l-4 pl-2 text-[11px] font-bold uppercase tracking-[0.16em]',
    headingStyle: { color: accent, borderColor: accent },
  };
  const contacts = contactParts(data);

  return (
    <article className="font-sans text-slate-800">
      <header className="px-10 py-8 text-white" style={{ backgroundColor: accent }}>
        <h1 className="text-3xl font-bold tracking-tight">
          {data.personal.fullName || 'Your Name'}
        </h1>
        {data.personal.headline && (
          <p className="mt-1 text-sm font-medium text-white/90">{data.personal.headline}</p>
        )}
        {contacts.length > 0 && (
          <p className="mt-2 text-xs text-white/85">{contacts.join('   ·   ')}</p>
        )}
      </header>

      <div className="px-10 py-8">
        <ResumeBody data={data} ctx={ctx} order={DEFAULT_ORDER} />
      </div>
    </article>
  );
};
