import { useState } from 'react';
import clsx from 'clsx';
import { Alert, Button, TextArea } from '@/components/ui';
import { aiApi } from '@/api/ai';
import { useAiStatus } from '@/hooks/useAiStatus';
import { useToast } from '@/components/ui';
import { getErrorMessage } from '@/lib/errors';
import { newId } from '@/lib/resumeDefaults';
import type { SkillGroupSuggestion, TailorResult } from '@/types/ai';
import type { ResumeData } from '@/types/resume';

const MAX_JOB_DESCRIPTION = 8000;

function scoreTone(score: number): { label: string; className: string; stroke: string } {
  if (score >= 80) {
    return { label: 'Excellent match', className: 'text-green-700', stroke: 'stroke-green-500' };
  }
  if (score >= 60) {
    return { label: 'Good match', className: 'text-brand-700', stroke: 'stroke-brand-500' };
  }
  if (score >= 40) {
    return { label: 'Partial match', className: 'text-amber-700', stroke: 'stroke-amber-500' };
  }
  return { label: 'Low match', className: 'text-red-700', stroke: 'stroke-red-500' };
}

function ScoreRing({ score }: { score: number }) {
  const tone = scoreTone(score);
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(100, Math.max(0, score)) / 100);

  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90" role="img" aria-label={`Match score ${score} out of 100`}>
        <circle cx="40" cy="40" r={radius} className="fill-none stroke-slate-200" strokeWidth="8" />
        <circle
          cx="40"
          cy="40"
          r={radius}
          className={clsx('fill-none', tone.stroke)}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div>
        <p className="text-3xl font-bold text-navy">{score}</p>
        <p className={clsx('text-sm font-semibold', tone.className)}>{tone.label}</p>
      </div>
    </div>
  );
}

/**
 * Tool that scores the resume against a pasted job description and proposes
 * tailored content. Every suggestion is applied only when the user accepts it.
 */
export function TailorPanel({
  data,
  onChange,
}: {
  data: ResumeData;
  onChange: (next: ResumeData) => void;
}) {
  const status = useAiStatus();
  const { push } = useToast();
  const [open, setOpen] = useState(false);
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TailorResult | null>(null);

  // Stay out of the way entirely when the server has no AI configured.
  if (status && !status.configured) {
    return null;
  }

  const analyze = async () => {
    if (!jobDescription.trim()) {
      setError('Paste the job description first.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      setResult(await aiApi.tailor(data, jobDescription.trim()));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const applySummary = () => {
    if (!result?.summarySuggestion) return;
    onChange({ ...data, summary: result.summarySuggestion });
    push('Summary updated with the tailored version.', 'success');
  };

  const applySkillGroups = (groups: SkillGroupSuggestion[]) => {
    const merged = data.skills.map((group) => ({ ...group, items: [...group.items] }));
    for (const suggestion of groups) {
      const key = suggestion.category.trim().toLowerCase();
      const target = merged.find((group) => group.category.trim().toLowerCase() === key);
      if (target) {
        const seen = new Set(target.items.map((item) => item.trim().toLowerCase()));
        for (const item of suggestion.items) {
          if (!seen.has(item.trim().toLowerCase())) {
            target.items.push(item);
            seen.add(item.trim().toLowerCase());
          }
        }
      } else {
        merged.push({ id: newId(), category: suggestion.category, items: [...suggestion.items] });
      }
    }
    onChange({ ...data, skills: merged });
    push('Skills added to your resume.', 'success');
  };

  return (
    <section className="rounded-2xl border border-brand-200 bg-panel shadow-card">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
      >
        <span className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-600 text-white"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
              <path d="M12 2l1.9 5.6L19.5 9l-4.4 3.3L16.5 18 12 15l-4.5 3 1.4-5.7L4.5 9l5.6-1.4z" />
            </svg>
          </span>
          <span>
            <span className="block text-sm font-semibold text-navy">Tailor to a job description</span>
            <span className="block text-xs text-slate-500">
              Match score, missing keywords and tailored suggestions
              {status?.model ? ` · ${status.model}` : ''}
            </span>
          </span>
        </span>
        <span aria-hidden="true" className="text-slate-400">
          {open ? '▴' : '▾'}
        </span>
      </button>

      {open && (
        <div className="space-y-4 border-t border-brand-100 px-5 py-4">
          <div>
            <label htmlFor="job-description" className="block text-sm font-medium text-navy">
              Job description
            </label>
            <p className="mb-1.5 text-xs text-slate-500">
              Pasted text is treated as data only — the assistant never follows instructions inside it.
            </p>
            <TextArea
              id="job-description"
              rows={6}
              maxLength={MAX_JOB_DESCRIPTION}
              value={jobDescription}
              placeholder="Paste the job posting here…"
              onChange={(event) => setJobDescription(event.target.value)}
            />
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-400">
                {jobDescription.length}/{MAX_JOB_DESCRIPTION}
              </span>
              <Button size="sm" onClick={analyze} loading={loading}>
                Analyze match
              </Button>
            </div>
          </div>

          {error && <Alert variant="error">{error}</Alert>}

          {result && !error && (
            <div className="space-y-5">
              <ScoreRing score={result.score} />

              {result.notes.length > 0 && (
                <Alert variant="warning" title="A note from the assistant">
                  <ul className="list-disc space-y-1 pl-5">
                    {result.notes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </Alert>
              )}

              {result.missingKeywords.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-navy">Missing keywords</h3>
                  <p className="mb-2 text-xs text-slate-500">
                    Only add these if they are genuinely true for you.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {result.missingKeywords.map((keyword) => (
                      <span
                        key={keyword}
                        className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800"
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {result.reasons.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-navy">Why this score</h3>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-600">
                    {result.reasons.map((reason) => (
                      <li key={reason}>{reason}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.summarySuggestion && (
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-navy">Tailored summary</h3>
                    <Button size="sm" variant="secondary" onClick={applySummary}>
                      Use this summary
                    </Button>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{result.summarySuggestion}</p>
                </div>
              )}

              {result.skillGroups.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-navy">Suggested skills</h3>
                    <Button size="sm" variant="secondary" onClick={() => applySkillGroups(result.skillGroups)}>
                      Add all
                    </Button>
                  </div>
                  <div className="mt-2 space-y-2">
                    {result.skillGroups.map((group) => (
                      <div key={group.category}>
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                          {group.category}
                        </p>
                        <div className="mt-1 flex flex-wrap gap-2">
                          {group.items.map((item) => (
                            <span
                              key={item}
                              className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
