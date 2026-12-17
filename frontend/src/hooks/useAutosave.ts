import { useCallback, useEffect, useRef, useState } from 'react';

export type SaveStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

interface AutosaveOptions {
  /** Debounce window in milliseconds. */
  delay?: number;
  /** When false, autosave is suspended (e.g. data still loading). */
  enabled?: boolean;
}

interface AutosaveResult {
  status: SaveStatus;
  lastSavedAt: Date | null;
  /** Persist immediately, bypassing the debounce. */
  saveNow: () => Promise<void>;
}

/**
 * Debounced autosave for a value. The save callback fires only when the value
 * actually changes, so mounting the editor never triggers a redundant write.
 */
export function useAutosave<T>(
  value: T,
  onSave: (value: T) => Promise<void>,
  options: AutosaveOptions = {},
): AutosaveResult {
  const { delay = 1200, enabled = true } = options;

  const [status, setStatus] = useState<SaveStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

  const saveRef = useRef(onSave);
  const valueRef = useRef(value);
  const lastSavedRef = useRef<string>(JSON.stringify(value));
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    saveRef.current = onSave;
  }, [onSave]);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const persist = useCallback(async () => {
    setStatus('saving');
    try {
      await saveRef.current(valueRef.current);
      lastSavedRef.current = JSON.stringify(valueRef.current);
      setLastSavedAt(new Date());
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  }, []);

  const saveNow = useCallback(async () => {
    clearTimer();
    await persist();
  }, [clearTimer, persist]);

  useEffect(() => {
    if (!enabled) return undefined;
    const serialized = JSON.stringify(value);
    if (serialized === lastSavedRef.current) {
      return undefined;
    }
    setStatus('pending');
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      void persist();
    }, delay);
    return clearTimer;
  }, [value, delay, enabled, persist, clearTimer]);

  useEffect(() => clearTimer, [clearTimer]);

  return { status, lastSavedAt, saveNow };
}
