import clsx from 'clsx';
import type { ReactNode } from 'react';
import { Button, TextInput } from '@/components/ui';

export function IconButton({
  label,
  onClick,
  disabled,
  children,
  tone = 'neutral',
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
  tone?: 'neutral' | 'danger';
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        'inline-flex h-8 w-8 items-center justify-center rounded-lg border bg-white transition',
        'disabled:cursor-not-allowed disabled:opacity-40',
        tone === 'danger'
          ? 'border-red-200 text-red-600 hover:bg-red-50'
          : 'border-slate-300 text-slate-500 hover:border-brand-300 hover:text-brand-700',
      )}
    >
      {children}
    </button>
  );
}

export function RepeatableCard({
  title,
  onRemove,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
  children,
}: {
  title: string;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-navy">{title}</p>
        <div className="flex items-center gap-1">
          <IconButton label="Move up" onClick={onMoveUp} disabled={!canMoveUp}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m6 15 6-6 6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </IconButton>
          <IconButton label="Move down" onClick={onMoveDown} disabled={!canMoveDown}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </IconButton>
          <IconButton label="Remove" onClick={onRemove} tone="danger">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
            </svg>
          </IconButton>
        </div>
      </div>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

export function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button variant="secondary" size="sm" onClick={onClick}>
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 5v14M5 12h14" strokeLinecap="round" />
      </svg>
      {label}
    </Button>
  );
}

/** Editor for an ordered list of plain strings (experience bullets, skill items). */
export function StringListEditor({
  label,
  items,
  onChange,
  placeholder,
  addLabel = 'Add item',
  onAiRewrite,
  aiDisabled,
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
  addLabel?: string;
  onAiRewrite?: (index: number, text: string) => void;
  aiDisabled?: boolean;
}) {
  const update = (index: number, text: string) => {
    const next = items.map((item, i) => (i === index ? text : item));
    onChange(next);
  };

  const remove = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-navy">{label}</p>
      {items.map((item, index) => (
        <div key={index} className="flex items-start gap-2">
          <TextInput
            value={item}
            placeholder={placeholder}
            aria-label={`${label} item ${index + 1}`}
            onChange={(event) => update(index, event.target.value)}
          />
          <div className="flex shrink-0 items-center gap-1 pt-1">
            {onAiRewrite && (
              <IconButton
                label="Improve with AI"
                onClick={() => onAiRewrite(index, item)}
                disabled={aiDisabled || !item.trim()}
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M12 3l1.6 4.7L18.3 9l-4.7 1.3L12 15l-1.6-4.7L5.7 9l4.7-1.3zM18.5 14l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
                </svg>
              </IconButton>
            )}
            <IconButton label="Move up" onClick={() => move(index, -1)} disabled={index === 0}>
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m6 15 6-6 6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </IconButton>
            <IconButton
              label="Move down"
              onClick={() => move(index, 1)}
              disabled={index === items.length - 1}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </IconButton>
            <IconButton label="Remove item" onClick={() => remove(index)} tone="danger">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
              </svg>
            </IconButton>
          </div>
        </div>
      ))}
      <Button variant="ghost" size="sm" onClick={() => onChange([...items, ''])}>
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 5v14M5 12h14" strokeLinecap="round" />
        </svg>
        {addLabel}
      </Button>
    </div>
  );
}
