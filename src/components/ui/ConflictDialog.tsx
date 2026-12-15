'use client';

import { AlertTriangle, RefreshCw } from 'lucide-react';

export interface ConflictState {
  recordId: string;
  expectedRevision: number;
  actualRevision: number;
  message: string;
  currentRecord: Record<string, unknown>;
}

export function ConflictDialog({
  conflict,
  onReload,
  onForceSave,
  onClose,
}: {
  conflict: ConflictState | null;
  onReload: () => void;
  onForceSave?: () => void;
  onClose: () => void;
}) {
  if (!conflict) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="conflict-dialog-title"
    >
      <div className="w-full max-w-lg rounded-lg border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <h2 id="conflict-dialog-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Concurrent Edit Conflict on {conflict.recordId}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              {conflict.message} Another session or external agent modified this file on disk while you were editing.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 border-y border-slate-200 py-3 text-xs font-mono tabular-nums dark:border-slate-800">
          <div>
            <div className="text-slate-500 dark:text-slate-400">Your Base Revision</div>
            <div className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              rev {conflict.expectedRevision}
            </div>
          </div>
          <div>
            <div className="text-slate-500 dark:text-slate-400">Latest Disk Revision</div>
            <div className="mt-0.5 text-sm font-semibold text-amber-700 dark:text-amber-400">
              rev {conflict.actualRevision}
            </div>
          </div>
        </div>

        <div className="mt-4 max-h-44 overflow-auto rounded border border-slate-200 bg-slate-50 p-3 text-xs font-mono text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
          <pre>{JSON.stringify(conflict.currentRecord, null, 2)}</pre>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onReload}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Reload Latest From Disk
          </button>
          {onForceSave && (
            <button
              type="button"
              onClick={onForceSave}
              className="rounded-md border border-amber-600/40 px-3.5 py-2 text-xs font-medium text-amber-700 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/40"
            >
              Apply My Edit Over rev {conflict.actualRevision}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
