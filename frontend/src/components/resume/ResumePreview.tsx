import clsx from 'clsx';
import type { ResumeData } from '@/types/resume';
import { templateMeta } from '@/lib/resumeDefaults';
import { templateComponent } from '@/components/resume/templates';

export function ResumePreview({
  data,
  templateKey,
  className,
  /** Adds the `.resume-print-root` hook used by the print stylesheet. */
  printable = true,
  /** Draws the rounded card chrome (border/shadow). Disabled for thumbnails. */
  chrome = true,
}: {
  data: ResumeData;
  templateKey: string;
  className?: string;
  printable?: boolean;
  chrome?: boolean;
}) {
  const Template = templateComponent(templateKey);
  const accent = templateMeta(templateKey).accent;

  return (
    <div
      className={clsx(
        'mx-auto w-full max-w-[820px] overflow-hidden bg-white',
        printable && 'resume-print-root',
        chrome && 'rounded-xl border border-slate-200 shadow-card',
        className,
      )}
    >
      <Template data={data} accent={accent} />
    </div>
  );
}
