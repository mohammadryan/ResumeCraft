import type { ReactNode } from 'react';
import { Card } from '@/components/ui';

/**
 * Temporary placeholder for features delivered in later phases.
 * Each page keeps its own copy so the route map stays explicit.
 */
export function PhasePlaceholder({
  phase,
  title,
  description,
  bullets,
}: {
  phase: string;
  title: string;
  description: string;
  bullets: string[];
}) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-600">{phase}</p>
        <h1 className="mt-1 text-2xl font-bold text-navy sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">{description}</p>
      </div>

      <Card className="p-6">
        <h2 className="text-sm font-semibold text-navy">Planned for this screen</h2>
        <ul className="mt-3 space-y-2">
          {bullets.map((bullet) => (
            <li key={bullet} className="flex items-start gap-2 text-sm text-slate-600">
              <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-navy sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
      </div>
      {action}
    </div>
  );
}
