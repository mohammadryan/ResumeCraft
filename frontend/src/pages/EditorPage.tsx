import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import clsx from 'clsx';
import { Alert, Button, FullPageLoader, useToast } from '@/components/ui';
import { ResumeForm } from '@/components/resume/ResumeForm';
import { ResumePreview } from '@/components/resume/ResumePreview';
import { TailorPanel } from '@/components/ai/TailorPanel';
import { resumeApi } from '@/api/resumes';
import { getErrorMessage } from '@/lib/errors';
import { exportResumePdf } from '@/lib/exportPdf';
import { useAutosave, type SaveStatus } from '@/hooks/useAutosave';
import {
  DEFAULT_TEMPLATE_KEY,
  TEMPLATES,
  emptyResumeData,
  normalizeResumeData,
} from '@/lib/resumeDefaults';
import type { Resume, ResumeData } from '@/types/resume';

export function EditorPage() {
  const { resumeId } = useParams<{ resumeId: string }>();
  const navigate = useNavigate();
  const [resume, setResume] = useState<Resume | null>(null);
  const [error, setError] = useState<string | null>(null);
  const loadedIdRef = useRef<string | null>(null);
  const creatingRef = useRef(false);

  useEffect(() => {
    if (resumeId) {
      if (loadedIdRef.current === resumeId) return;
      loadedIdRef.current = resumeId;
      setResume(null);
      setError(null);
      resumeApi
        .get(resumeId)
        .then(setResume)
        .catch((err) => setError(getErrorMessage(err)));
      return;
    }

    if (creatingRef.current) return;
    creatingRef.current = true;
    resumeApi
      .create({ title: 'Untitled resume', templateKey: DEFAULT_TEMPLATE_KEY, data: emptyResumeData() })
      .then((created) => {
        loadedIdRef.current = created.id;
        setResume(created);
        navigate(`/resumes/${created.id}`, { replace: true });
      })
      .catch((err) => {
        creatingRef.current = false;
        setError(getErrorMessage(err));
      });
  }, [resumeId, navigate]);

  if (error) {
    return (
      <div className="mx-auto max-w-lg space-y-4">
        <Alert variant="error" title="We couldn't open this resume">
          {error}
        </Alert>
        <Link to="/dashboard" className="rc-link text-sm">
          Back to dashboard
        </Link>
      </div>
    );
  }

  if (!resume) {
    return <FullPageLoader label="Preparing your editor…" />;
  }

  return <ResumeEditor key={resume.id} resume={resume} />;
}

function statusLabel(status: SaveStatus, lastSavedAt: Date | null): string {
  switch (status) {
    case 'pending':
      return 'Unsaved changes';
    case 'saving':
      return 'Saving…';
    case 'saved':
      return lastSavedAt
        ? `Saved at ${lastSavedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
        : 'Saved';
    case 'error':
      return 'Could not save';
    default:
      return 'All changes saved';
  }
}

function ResumeEditor({ resume }: { resume: Resume }) {
  const [title, setTitle] = useState(resume.title);
  const [templateKey, setTemplateKey] = useState(resume.templateKey);
  const [data, setData] = useState<ResumeData>(() => normalizeResumeData(resume.data));
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');
  const [exportOpen, setExportOpen] = useState(false);
  const [exportingDocx, setExportingDocx] = useState(false);
  const { push } = useToast();

  const payload = useMemo(() => ({ title, templateKey, data }), [title, templateKey, data]);

  const save = useCallback(
    async (value: typeof payload) => {
      const safeTitle = value.title.trim() || 'Untitled resume';
      await resumeApi.update(resume.id, { ...value, title: safeTitle });
    },
    [resume.id],
  );

  const { status, lastSavedAt, saveNow } = useAutosave(payload, save);

  const handleManualSave = async () => {
    await saveNow();
    push(status === 'error' ? 'Save failed. Please try again.' : 'Resume saved.', status === 'error' ? 'error' : 'success');
  };

  const handleExportPdf = () => {
    setExportOpen(false);
    // The preview is always rendered on desktop but hidden behind a tab on
    // mobile — make sure it is visible before the print dialog opens.
    setMobileTab('preview');
    window.setTimeout(() => exportResumePdf(), 80);
  };

  const handleExportDocx = async () => {
    setExportOpen(false);
    setExportingDocx(true);
    try {
      // Loaded on demand so the (sizeable) docx library stays out of the main bundle.
      const { exportResumeDocx } = await import('@/lib/exportDocx');
      await exportResumeDocx(data, templateKey, title.trim() || 'resume');
      push('DOCX downloaded.', 'success');
    } catch {
      push('Could not generate the DOCX file. Please try again.', 'error');
    } finally {
      setExportingDocx(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Link to="/dashboard" className="rc-link shrink-0 text-sm">
            ← Dashboard
          </Link>
          <label htmlFor="resume-title" className="sr-only">
            Resume title
          </label>
          <input
            id="resume-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="rc-input min-w-0 flex-1 font-semibold"
            placeholder="Resume title"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="resume-template" className="sr-only">
            Template
          </label>
          <select
            id="resume-template"
            value={templateKey}
            onChange={(event) => setTemplateKey(event.target.value)}
            className="rc-input w-auto"
          >
            {TEMPLATES.map((template) => (
              <option key={template.key} value={template.key}>
                {template.name}
              </option>
            ))}
          </select>

          <span
            aria-live="polite"
            className={clsx(
              'text-xs font-medium',
              status === 'error' ? 'text-red-600' : 'text-slate-500',
            )}
          >
            {statusLabel(status, lastSavedAt)}
          </span>

          <div className="relative">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setExportOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={exportOpen}
              loading={exportingDocx}
            >
              Export
              <span aria-hidden="true">▾</span>
            </Button>
            {exportOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setExportOpen(false)}
                  aria-hidden="true"
                />
                <div
                  role="menu"
                  aria-label="Export options"
                  className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lift"
                >
                  <button
                    type="button"
                    role="menuitem"
                    className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-panel"
                    onClick={handleExportPdf}
                  >
                    Download PDF
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="block w-full px-3 py-2 text-left text-sm text-slate-700 hover:bg-panel"
                    onClick={handleExportDocx}
                  >
                    Download DOCX
                  </button>
                </div>
              </>
            )}
          </div>

          <Button size="sm" onClick={handleManualSave} loading={status === 'saving'}>
            Save
          </Button>
        </div>
      </div>

      <TailorPanel data={data} onChange={setData} />

      <div className="flex gap-2 lg:hidden" role="tablist" aria-label="Editor and preview">
        {(['edit', 'preview'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={mobileTab === tab}
            onClick={() => setMobileTab(tab)}
            className={clsx(
              'flex-1 rounded-lg border px-3 py-2 text-sm font-semibold transition',
              mobileTab === tab
                ? 'border-brand-600 bg-brand-50 text-brand-700'
                : 'border-slate-300 bg-white text-slate-600',
            )}
          >
            {tab === 'edit' ? 'Edit' : 'Preview'}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className={clsx('space-y-4', mobileTab === 'edit' ? 'block' : 'hidden', 'lg:block')}>
          <ResumeForm value={data} onChange={setData} />
        </div>

        <div className={clsx(mobileTab === 'preview' ? 'block' : 'hidden', 'lg:block')}>
          <div className="lg:sticky lg:top-20">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Live preview</p>
            <ResumePreview data={data} templateKey={templateKey} />
          </div>
        </div>
      </div>
    </div>
  );
}
