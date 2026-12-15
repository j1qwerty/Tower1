'use client';

import {
  Archive,
  CheckCircle2,
  Clock,
  FileEdit,
  MessageSquareWarning,
  PauseCircle,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { RecordStatus } from '@/lib/types';

const STATUS_META: Record<
  string,
  { label: string; className: string; Icon: typeof CheckCircle2 }
> = {
  draft: {
    label: 'Draft',
    className: 'text-slate-600 dark:text-slate-400',
    Icon: FileEdit,
  },
  submitted: {
    label: 'Submitted',
    className: 'text-blue-700 dark:text-blue-400',
    Icon: Clock,
  },
  under_review: {
    label: 'Under Review',
    className: 'text-amber-700 dark:text-amber-400',
    Icon: Clock,
  },
  pending: {
    label: 'Pending',
    className: 'text-amber-700 dark:text-amber-400',
    Icon: Clock,
  },
  accepted: {
    label: 'Accepted',
    className: 'text-emerald-700 dark:text-emerald-400',
    Icon: CheckCircle2,
  },
  approved: {
    label: 'Approved',
    className: 'text-emerald-700 dark:text-emerald-400',
    Icon: CheckCircle2,
  },
  promoted: {
    label: 'Promoted',
    className: 'text-blue-700 dark:text-blue-400',
    Icon: Sparkles,
  },
  shortlisted: {
    label: 'Shortlisted',
    className: 'text-blue-700 dark:text-blue-400',
    Icon: Sparkles,
  },
  candidate: {
    label: 'Candidate',
    className: 'text-slate-600 dark:text-slate-400',
    Icon: Clock,
  },
  revision_requested: {
    label: 'Changes Requested',
    className: 'text-amber-700 dark:text-amber-400',
    Icon: MessageSquareWarning,
  },
  needs_regeneration: {
    label: 'Regenerate',
    className: 'text-amber-700 dark:text-amber-400',
    Icon: MessageSquareWarning,
  },
  deferred: {
    label: 'Deferred',
    className: 'text-slate-600 dark:text-slate-400',
    Icon: PauseCircle,
  },
  rejected: {
    label: 'Rejected',
    className: 'text-red-700 dark:text-red-400',
    Icon: XCircle,
  },
  archived: {
    label: 'Archived',
    className: 'text-slate-500 dark:text-slate-500',
    Icon: Archive,
  },
};

export function StatusText({ status }: { status: RecordStatus | string }) {
  const meta = STATUS_META[status] || {
    label: status,
    className: 'text-slate-600 dark:text-slate-400',
    Icon: Clock,
  };
  const Icon = meta.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${meta.className}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
