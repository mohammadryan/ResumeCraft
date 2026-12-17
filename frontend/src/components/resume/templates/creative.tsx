import type { FC } from 'react';
import {
  ResumeBody,
  contactParts,
  type SectionCtx,
  type SectionKey,
  type TemplateProps,
} from './shared';

/**
 * Two-column layout: contact, skills, certifications and languages sit in a
 * sidebar. The main column is rendered first in the DOM so screen readers and
 * ATS parsers still read the most important content first.
 */
const MAIN_ORDER: SectionKey[] = ['summary', 'experience', 'education', 'projects'];
const SIDE_ORDER: SectionKey[] = ['skills', 'certifications', 'languages'];

export const CreativeTemplate: FC<TemplateProps> = ({ data, accent }) => {
  const mainCtx: SectionCtx = {
    accent,
    headingClass: 'mb-2 text-[11px] font-bold uppercase tracking-[0.16em]',
    headingStyle: { color: accent },
  };
  const sideCtx: SectionCtx = {
    accent,
    headingClass: 'mb-2 text-[10px] font-bold uppercase tracking-[0.16em]',
    headingStyle: { color: accent },
    skillChips: true,
  };
  const contacts = contactParts(data);

  return (
    <article className="font-sans text-slate-800">
      <header className="px-10 py-8" style={{ backgroundColor: accent }}>
        <h1 className="text-3xl font-bold tracking-tight text-white">
          {data.personal.fullName || 'Your Name'}
        </h1>
        {data.personal.headline && (
          <p className="mt-1 text-sm font-medium text-white/90">{data.personal.headline}</p>
        )}
      </header>

      <div className="grid grid-cols-1 gap-8 px-10 py-8 sm:grid-cols-[13rem_1fr]">
        <main className="col-start-1 row-start-1 space-y-4 sm:col-start-2">
          <ResumeBody data={data} ctx={mainCtx} order={MAIN_ORDER} />
        </main>

        <aside className="col-start-1 row-start-2 space-y-4 sm:col-start-1 sm:row-start-1">
          {contacts.length > 0 && (
            <section>
              <h2 className={sideCtx.headingClass} style={sideCtx.headingStyle}>
                Contact
              </h2>
              <ul className="space-y-1 text-xs text-slate-600">
                {contacts.map((entry) => (
                  <li key={entry} className="break-words">
                    {entry}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <ResumeBody data={data} ctx={sideCtx} order={SIDE_ORDER} />
        </aside>
      </div>
    </article>
  );
};
