import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { Alert, Button, EmptyState, Modal, SkeletonBlock, TextInput, useToast } from '@/components/ui';
import { PageHeading } from '@/components/layout/PageHeading';
import { resumeApi } from '@/api/resumes';
import { getErrorMessage } from '@/lib/errors';
import { DEFAULT_TEMPLATE_KEY, templateMeta } from '@/lib/resumeDefaults';
import { useAuth } from '@/auth/AuthContext';
import type { ResumeSummary } from '@/types/resume';

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
}

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { push } = useToast();

  const [resumes, setResumes] = useState<ResumeSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [renameTarget, setRenameTarget] = useState<ResumeSummary | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ResumeSummary | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const list = await resumeApi.list();
      setResumes(list);
    } catch (err) {
      setError(getErrorMessage(err));
      setResumes([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async () => {
    setCreating(true);
    try {
      const created = await resumeApi.create({
        title: 'Untitled resume',
        templateKey: DEFAULT_TEMPLATE_KEY,
      });
      navigate(`/resumes/${created.id}`);
    } catch (err) {
      push(getErrorMessage(err), 'error');
      setCreating(false);
    }
  };

  const openRename = (resume: ResumeSummary) => {
    setRenameTarget(resume);
    setRenameValue(resume.title);
  };

  const submitRename = async () => {
    if (!renameTarget) return;
    const title = renameValue.trim();
    if (!title) {
      push('Please enter a title.', 'error');
      return;
    }
    setBusyId(renameTarget.id);
    try {
      const updated = await resumeApi.rename(renameTarget.id, title);
      setResumes((current) =>
        current ? current.map((item) => (item.id === updated.id ? { ...item, title: updated.title } : item)) : current,
      );
      setRenameTarget(null);
      push('Resume renamed.', 'success');
    } catch (err) {
      push(getErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (resume: ResumeSummary) => {
    setBusyId(resume.id);
    try {
      const copy = await resumeApi.duplicate(resume.id);
      push('Resume duplicated.', 'success');
      navigate(`/resumes/${copy.id}`);
    } catch (err) {
      push(getErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const submitDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await resumeApi.remove(deleteTarget.id);
      setResumes((current) => (current ? current.filter((item) => item.id !== deleteTarget.id) : current));
      push('Resume deleted.', 'success');
      setDeleteTarget(null);
    } catch (err) {
      push(getErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageHeading
          title={`Welcome, ${user?.displayName ?? 'there'}`}
          description="Create, rename, duplicate and delete your resume versions."
        />
        <Button onClick={handleCreate} loading={creating}>
          New resume
        </Button>
      </div>

      {error && (
        <Alert variant="error" title="We couldn't load your resumes">
          {error}
        </Alert>
      )}

      {resumes === null ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <SkeletonBlock key={index} className="h-40" />
          ))}
        </div>
      ) : resumes.length === 0 ? (
        <EmptyState
          title="No resumes yet"
          description="Start from scratch and build an ATS-friendly resume, or upload an existing one later."
          icon={
            <svg viewBox="0 0 24 24" className="h-10 w-10" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" strokeLinejoin="round" />
              <path d="M14 3v5h5" strokeLinejoin="round" />
              <path d="M9 13h6M9 17h4" strokeLinecap="round" />
            </svg>
          }
          action={
            <Button onClick={handleCreate} loading={creating}>
              Create your first resume
            </Button>
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {resumes.map((resume) => {
            const busy = busyId === resume.id;
            return (
              <li
                key={resume.id}
                className={clsx(
                  'flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-card transition',
                  busy && 'opacity-60',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="min-w-0 truncate text-base font-semibold text-navy" title={resume.title}>
                    {resume.title}
                  </h2>
                  <span className="shrink-0 rounded-full bg-panel px-2 py-0.5 text-xs font-semibold text-brand-700">
                    {templateMeta(resume.templateKey).name}
                  </span>
                </div>

                <p className="mt-1 min-h-[1.25rem] truncate text-sm text-slate-600">
                  {resume.fullName || '—'}
                  {resume.headline ? ` · ${resume.headline}` : ''}
                </p>
                <p className="mt-1 text-xs text-slate-400">Updated {formatWhen(resume.updatedAt)}</p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Link to={`/resumes/${resume.id}`}>
                    <Button size="sm">Open</Button>
                  </Link>
                  <Button size="sm" variant="secondary" onClick={() => openRename(resume)} disabled={busy}>
                    Rename
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => handleDuplicate(resume)} disabled={busy}>
                    Duplicate
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setDeleteTarget(resume)} disabled={busy}>
                    Delete
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={renameTarget !== null}
        onClose={() => setRenameTarget(null)}
        title="Rename resume"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRenameTarget(null)}>
              Cancel
            </Button>
            <Button onClick={submitRename} loading={busyId === renameTarget?.id}>
              Save
            </Button>
          </>
        }
      >
        <label htmlFor="rename-title" className="block text-sm font-medium text-navy">
          Title
        </label>
        <TextInput
          id="rename-title"
          className="mt-1"
          value={renameValue}
          maxLength={160}
          autoFocus
          onChange={(event) => setRenameValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void submitRename();
          }}
        />
      </Modal>

      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete resume"
        description={`“${deleteTarget?.title ?? ''}” will be permanently removed. This cannot be undone.`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={submitDelete} loading={busyId === deleteTarget?.id}>
              Delete
            </Button>
          </>
        }
      />
    </div>
  );
}
