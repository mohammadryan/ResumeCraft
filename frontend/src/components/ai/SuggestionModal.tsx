import { useEffect, useState } from 'react';
import { Alert, Button, Modal, Spinner, TextArea } from '@/components/ui';

/**
 * Shows a single before/after AI suggestion. The user can accept it as-is,
 * edit the wording first, or reject it outright.
 */
export function SuggestionModal({
  open,
  title,
  description,
  loading,
  error,
  original,
  suggestion,
  notes,
  originalLabel = 'Current',
  suggestionLabel = 'Suggested',
  onAccept,
  onClose,
}: {
  open: boolean;
  title: string;
  description?: string;
  loading: boolean;
  error: string | null;
  original: string;
  suggestion: string;
  notes: string[];
  originalLabel?: string;
  suggestionLabel?: string;
  onAccept: (value: string) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(suggestion);

  useEffect(() => {
    // Reset the editable draft whenever a new suggestion arrives.
    setDraft(suggestion);
  }, [suggestion, open]);

  const canAccept = !loading && !error && draft.trim().length > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Reject
          </Button>
          <Button disabled={!canAccept} onClick={() => onAccept(draft.trim())}>
            Accept
          </Button>
        </>
      }
    >
      {loading && (
        <div className="flex items-center gap-3 text-sm text-slate-500" role="status" aria-live="polite">
          <Spinner />
          Asking the assistant…
        </div>
      )}

      {!loading && error && (
        <Alert variant="error" title="The assistant couldn't help this time">
          {error}
        </Alert>
      )}

      {!loading && !error && (
        <div className="space-y-4">
          {notes.length > 0 && (
            <Alert variant="warning" title="The assistant needs a little more information">
              <ul className="list-disc space-y-1 pl-5">
                {notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </Alert>
          )}

          {original.trim().length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{originalLabel}</p>
              <p className="mt-1 whitespace-pre-wrap rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-500">
                {original}
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="ai-suggestion"
              className="text-xs font-semibold uppercase tracking-wide text-brand-700"
            >
              {suggestionLabel}
            </label>
            <TextArea
              id="ai-suggestion"
              rows={4}
              className="mt-1"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <p className="mt-1 text-xs text-slate-500">
              Edit the wording before accepting if you'd like to fine-tune it.
            </p>
          </div>
        </div>
      )}
    </Modal>
  );
}
