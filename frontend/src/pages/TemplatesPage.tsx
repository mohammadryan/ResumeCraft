import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Button, Card, useToast } from '@/components/ui';
import { PageHeading } from '@/components/layout/PageHeading';
import { ResumePreview } from '@/components/resume/ResumePreview';
import { resumeApi } from '@/api/resumes';
import { getErrorMessage } from '@/lib/errors';
import { TEMPLATES, emptyResumeData, normalizeResumeData } from '@/lib/resumeDefaults';
import { SAMPLE_RESUME, resumeDataIsEmpty } from '@/lib/sampleResume';
import type { Resume, ResumeSummary } from '@/types/resume';

/** Fixed A4-ish width used to scale previews down into thumbnails. */
const PAGE_WIDTH = 794;
const THUMB_SCALE = 0.38;
const THUMB_WIDTH = 302;

export function TemplatesPage() {
  const navigate = useNavigate();
  const { push } = useToast();
  const [summaries, setSummaries] = useState<ResumeSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [active, setActive] = useState<Resume | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [applyingKey, setApplyingKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    resumeApi
      .list()
      .then((list) => {
        if (cancelled) return;
        setSummaries(list);
        setSelectedId(list[0]?.id ?? null);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setActive(null);
      return;
    }
    let cancelled = false;
    resumeApi
      .get(selectedId)
      .then((doc) => {
        if (!cancelled) setActive(doc);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  const activeData = active ? normalizeResumeData(active.data) : null;
  const showSample = !activeData || resumeDataIsEmpty(activeData);
  const previewData = showSample ? SAMPLE_RESUME : activeData;

  const applyTemplate = async (templateKey: string) => {
    setApplyingKey(templateKey);
    try {
      if (active) {
        await resumeApi.update(active.id, {
          title: active.title,
          templateKey,
          data: normalizeResumeData(active.data),
        });
        navigate(`/resumes/${active.id}`);
      } else {
        const created = await resumeApi.create({
          title: 'Untitled resume',
          templateKey,
          data: emptyResumeData(),
        });
        navigate(`/resumes/${created.id}`);
      }
    } catch (err) {
      push(getErrorMessage(err), 'error');
      setApplyingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeading
        title="Template gallery"
        description="Pick a layout for your resume. Switching a template always keeps everything you have written."
      />

      {error && (
        <Alert variant="error" title="We couldn't load your resumes">
          {error}
        </Alert>
      )}

      {summaries.length > 0 && (
        <label className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <span className="font-medium text-slate-700">Preview with</span>
          <select
            value={selectedId ?? ''}
            onChange={(event) => setSelectedId(event.target.value)}
            className="rc-input w-auto"
          >
            {summaries.map((resume) => (
              <option key={resume.id} value={resume.id}>
                {resume.title}
              </option>
            ))}
          </select>
          <span className="text-xs text-slate-400">
            {showSample ? 'Showing example content.' : 'Showing your own content.'}
          </span>
        </label>
      )}

      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {TEMPLATES.map((template) => {
          const isCurrent = active?.templateKey === template.key;
          return (
            <Card key={template.key} className="flex flex-col overflow-hidden">
              <div className="border-b border-slate-100 bg-slate-50 p-3">
                <div
                  className="mx-auto w-full overflow-hidden rounded-lg border border-slate-200 bg-white"
                  style={{ maxWidth: THUMB_WIDTH, height: 300 }}
                >
                  <div
                    className="origin-top-left"
                    style={{ width: PAGE_WIDTH, transform: `scale(${THUMB_SCALE})` }}
                  >
                    <ResumePreview
                      data={previewData}
                      templateKey={template.key}
                      printable={false}
                      chrome={false}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-3 p-4">
                <div>
                  <h2 className="text-base font-semibold text-navy">{template.name}</h2>
                  <p className="mt-1 text-sm text-slate-600">{template.description}</p>
                </div>
                <div className="mt-auto flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-400">ATS-friendly</span>
                  <Button
                    size="sm"
                    variant={isCurrent ? 'secondary' : 'primary'}
                    loading={applyingKey === template.key}
                    onClick={() => applyTemplate(template.key)}
                  >
                    {isCurrent ? 'Open editor' : active ? 'Use for this resume' : 'Start with this'}
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
