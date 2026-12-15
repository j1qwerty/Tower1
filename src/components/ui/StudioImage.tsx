'use client';

import { useState } from 'react';
import { ImageOff } from 'lucide-react';

export function StudioImage({
  entityId,
  filename,
  alt,
  className = 'h-full w-full object-cover',
}: {
  entityId: string;
  filename: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = `/api/images/${encodeURIComponent(entityId)}/${encodeURIComponent(filename)}`;

  if (failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-slate-100 p-4 text-center text-slate-500 dark:bg-slate-800/80 dark:text-slate-400">
        <ImageOff className="h-5 w-5" aria-hidden="true" />
        <span className="text-xs font-medium">{alt}</span>
        <span className="font-mono text-[11px] opacity-75">{filename}</span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
