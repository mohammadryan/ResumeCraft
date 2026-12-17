import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { Alert, Button, Modal, Spinner } from '@/components/ui';
import type { SkillGroupSuggestion } from '@/types/ai';

/**
 * Presents AI-suggested skill groups for review. Nothing is added until the user
 * selects the groups they want and confirms.
 */
export function SkillsModal({
  open,
  loading,
  error,
  notes,
  groups,
  existingSkills,
  onAccept,
  onClose,
}: {
  open: boolean;
  loading: boolean;
  error: string | null;
  notes: string[];
  groups: SkillGroupSuggestion[];
  existingSkills: string[];
  onAccept: (groups: SkillGroupSuggestion[]) => void;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<boolean[]>([]);

  useEffect(() => {
    // Default to selecting every suggested group.
    setSelected(groups.map(() => true));
  }, [groups, open]);

  const existing = new Set(existingSkills.map((skill) => skill.trim().toLowerCase()));
  const chosen = groups.filter((_, index) => selected[index]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Suggested skills"
      description="Only skills supported by your existing content are suggested. Choose what to add."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={loading || !!error || chosen.length === 0} onClick={() => onAccept(chosen)}>
            Add selected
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

      {!loading && !error && groups.length === 0 && (
        <Alert variant="info" title="Nothing to add yet">
          The assistant couldn't find skills that are clearly supported by your resume. Add a little more
          detail to your experience or projects and try again.
        </Alert>
      )}

      {!loading && !error && groups.length > 0 && (
        <div className="space-y-4">
          {notes.length > 0 && (
            <Alert variant="warning" title="A note from the assistant">
              <ul className="list-disc space-y-1 pl-5">
                {notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </Alert>
          )}

          <div className="space-y-3">
            {groups.map((group, index) => (
              <div key={`${group.category}-${index}`} className="rounded-xl border border-slate-200 p-3">
                <label className="flex items-center gap-2 text-sm font-semibold text-navy">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-brand-600"
                    checked={selected[index] ?? false}
                    onChange={(event) =>
                      setSelected((current) => {
                        const next = [...current];
                        next[index] = event.target.checked;
                        return next;
                      })
                    }
                  />
                  {group.category}
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {group.items.map((item) => (
                    <span
                      key={item}
                      className={clsx(
                        'rounded-full px-2.5 py-1 text-xs font-medium',
                        existing.has(item.trim().toLowerCase())
                          ? 'bg-slate-100 text-slate-400 line-through'
                          : 'bg-brand-50 text-brand-700',
                      )}
                      title={existing.has(item.trim().toLowerCase()) ? 'Already on your resume' : undefined}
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
    </Modal>
  );
}
