'use client';

import { useCallback, useState } from 'react';
import type { WorkspaceSnapshot } from '@/lib/types';

export function useWorkspace(initialSnapshot: WorkspaceSnapshot) {
  const [workspace, setWorkspace] = useState<WorkspaceSnapshot>(initialSnapshot);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch('/api/workspace', { cache: 'no-store' });
      if (res.ok) {
        const next = (await res.json()) as WorkspaceSnapshot;
        setWorkspace(next);
      }
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  return { workspace, setWorkspace, refresh, isRefreshing };
}
