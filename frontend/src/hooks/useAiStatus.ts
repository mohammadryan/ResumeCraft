import { useEffect, useState } from 'react';
import { fetchAiStatus } from '@/api/ai';
import type { AiStatus } from '@/types/ai';

/** Returns the AI availability status, or `null` while it is still loading. */
export function useAiStatus(): AiStatus | null {
  const [status, setStatus] = useState<AiStatus | null>(null);

  useEffect(() => {
    let active = true;
    fetchAiStatus().then((value) => {
      if (active) setStatus(value);
    });
    return () => {
      active = false;
    };
  }, []);

  return status;
}
