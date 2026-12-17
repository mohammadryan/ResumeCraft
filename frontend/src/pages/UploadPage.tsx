import { useCallback, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { Alert, Button, Card, Field, Spinner, TextArea, TextInput, useToast } from '@/components/ui';
import { PageHeading } from '@/components/layout/PageHeading';
import { ResumeForm } from '@/components/resume/ResumeForm';
import { ResumePreview } from '@/components/resume/ResumePreview';
import { importApi } from '@/api/imports';
import { resumeApi } from '@/api/resumes';
import { getErrorMessage } from '@/lib/errors';
import { DEFAULT_TEMPLATE_KEY, TEMPLATES, normalizeResumeData } from '@/lib/resumeDefaults';
import type { ParsedResume, ResumeData } from '@/types/resume';

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED_EXTENSIONS = ['pdf', 'docx'];
const ACCEPT_ATTRIBUTE = '.pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

type Stage = 'upload' | 'parsing' | 'review';

function validateFile(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ACCEPTED_EXTENSIONS.includes(extension)) {
    return 'Please upload a PDF or DOCX file.';
  }
  if (file.size > MAX_BYTES) {
    return 'That file is larger than the 5 MB limit.';
  }
  if (file.size === 0) {
    return 'That file appears to be empty.';
  }
  return null;
}

function titleFromFileName(fileName: string | null): string {
  if (!fileName) return 'Imported resume';
  const base = fileName.replace(/\.[^.]+$/, '').trim();
  return base ? base.slice(0, 160) : 'Imported resume';
}

export function UploadPage() {
  const navigate = useNavigate();
  const { push } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);

  const [stage, setStage] = useState<Stage>('upload');
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [result, setResult] = useState<ParsedResume | null>(null);
  const [data, setData] = useState<ResumeData | null>(null);
  const [title, setTitle] = useState('Imported resume');
  const [templateKey, setTemplateKey] = useState(DEFAULT_TEMPLATE_KEY);
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit');

  const [sourceText, setSourceText] = useState('');
  const [sourceOpen, setSourceOpen] = useState(false);
  const [reparsing, setReparsing] = useState(false);
  const [creating, setCreating] = useState(false);

  const applyResult = useCallback((parsed: ParsedResume) => {
    setResult(parsed);
    setData(normalizeResumeData(parsed.data));
    setSourceText(parsed.rawText);
    setTitle(titleFromFileName(parsed.fileName));
    setStage('review');
  }, []);

  const upload = useCallback(
    async (file: File) => {
      const validationError = validateFile(file);
      if (validationError) {
        setError(validationError);
        return;
      }
      setError(null);
      setStage('parsing');
      try {
        const parsed = await importApi.upload(file);
        applyResult(parsed);
      } catch (err) {
        setError(getErrorMessage(err));
        setStage('upload');
      }
    },
    [applyResult],
  );

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void upload(file);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void upload(file);
  };

  const reset = () => {
    setStage('upload');
    setResult(null);
    setData(null);
    setSourceText('');
    setError(null);
    setDragging(false);
  };

  const handleReparse = async () => {
    if (!sourceText.trim()) {
      push('Add some text before re-running the analysis.', 'error');
      return;
    }
    setReparsing(true);
    try {
      const parsed = await importApi.parseText(sourceText);
      setResult(parsed);
      setData(normalizeResumeData(parsed.data));
      push('Re-analysed your text.', 'success');
    } catch (err) {
      push(getErrorMessage(err), 'error');
    } finally {
      setReparsing(false);
    }
  };

  const handleCreate = async () => {
    if (!data) return;
    setCreating(true);
    try {
      const created = await resumeApi.create({
        title: title.trim() || 'Imported resume',
        templateKey,
        data,
      });
      push('Resume created from your upload.', 'success');
      navigate(`/resumes/${created.id}`);
    } catch (err) {
      push(getErrorMessage(err), 'error');
    } finally {
      setCreating(false);
    }
  };

  if (stage === 'upload') {
    return (
      <div className="space-y-6">
        <PageHeading
          title="Upload an existing resume"
          description="Drop in a PDF or DOCX and we'll extract the text and structure it into editable fields you can review."
        />

        {error && (
          <Alert variant="error" title="We couldn't use that file">
            {error}
          </Alert>
        )}

        <label
          htmlFor="resume-file"
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={clsx(
            'flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-16 text-center transition',
            dragging
              ? 'border-brand-500 bg-panel'
              : 'border-slate-300 bg-slate-50/60 hover:border-brand-300 hover:bg-panel/60',
          )}
        >
          <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M12 16V4m0 0L8 8m4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span className="text-base font-semibold text-navy">Drag &amp; drop your resume here</span>
          <span className="mt-1 text-sm text-slate-500">PDF or DOCX · up to 5 MB</span>
          <span className="mt-5 inline-flex h-10 items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm">
            Browse files
          </span>
          <input
            id="resume-file"
            ref={inputRef}
            type="file"
            accept={ACCEPT_ATTRIBUTE}
            className="sr-only"
            onChange={handleInputChange}
          />
        </label>

        <Card className="p-6">
          <h2 className="text-sm font-semibold text-navy">What happens next</h2>
          <ul className="mt-3 space-y-2">
            {[
              'We extract the text from your file with Apache Tika — right here on the server.',
              'The text is structured into editable sections: contact details, summary, experience and more.',
              'You review and correct every field before anything is saved.',
              'Your file is never stored — it is only kept in memory while we read it.',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                <span aria-hidden="true" className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    );
  }

  if (stage === 'parsing') {
    return (
      <div className="space-y-6">
        <PageHeading title="Upload an existing resume" />
        <Card className="flex flex-col items-center justify-center gap-3 px-6 py-20 text-center">
          <Spinner className="h-8 w-8 text-brand-600" />
          <p className="text-base font-semibold text-navy">Extracting and structuring your resume…</p>
          <p className="text-sm text-slate-500">This usually takes a few seconds.</p>
        </Card>
      </div>
    );
  }

  const warnings = result?.warnings ?? [];

  return (
    <div className="space-y-6">
      <PageHeading
        title="Review your resume"
        description="Check the extracted details, fix anything that looks off, then save it as a resume."
      />

      <Alert variant="info" title="Automatic parsing is a starting point">
        We only extracted what was written in your document — we never invent employers, dates or
        skills. Please review each section carefully before saving.
      </Alert>

      {warnings.length > 0 && (
        <Alert variant="warning" title="A few things to double-check">
          <ul className="list-disc space-y-1 pl-5">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </Alert>
      )}

      <Card className="p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 gap-4 sm:grid-cols-2 lg:max-w-2xl">
            <Field label="Resume title" htmlFor="import-title">
              <TextInput
                id="import-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </Field>
            <Field label="Template" htmlFor="import-template">
              <select
                id="import-template"
                value={templateKey}
                onChange={(event) => setTemplateKey(event.target.value)}
                className="rc-input"
              >
                {TEMPLATES.map((template) => (
                  <option key={template.key} value={template.key}>
                    {template.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" onClick={reset} disabled={creating}>
              Upload a different file
            </Button>
            <Button onClick={handleCreate} loading={creating} disabled={!data}>
              Create resume
            </Button>
          </div>
        </div>
      </Card>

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
          {data && <ResumeForm value={data} onChange={setData} />}
        </div>

        <div className={clsx(mobileTab === 'preview' ? 'block' : 'hidden', 'lg:block')}>
          <div className="lg:sticky lg:top-20">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Live preview</p>
            {data && <ResumePreview data={data} templateKey={templateKey} />}
          </div>
        </div>
      </div>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-navy">Extracted text</h2>
            <p className="mt-1 text-sm text-slate-500">
              Something in the wrong place? Edit the raw text and re-run the analysis.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              aria-expanded={sourceOpen}
              onClick={() => setSourceOpen((open) => !open)}
            >
              {sourceOpen ? 'Hide text' : 'Show text'}
            </Button>
            <Button size="sm" variant="secondary" onClick={handleReparse} loading={reparsing}>
              Re-run analysis
            </Button>
          </div>
        </div>

        {sourceOpen && (
          <TextArea
            aria-label="Extracted resume text"
            className="mt-4 font-mono text-xs"
            rows={14}
            value={sourceText}
            onChange={(event) => setSourceText(event.target.value)}
          />
        )}
      </Card>
    </div>
  );
}
