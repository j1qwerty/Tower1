import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#F8F9FA] px-6 text-center text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      <p className="font-mono text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
        404 · Not Found
      </p>
      <h1 className="mt-2 font-display text-2xl font-bold tracking-tight">
        Studio view not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
        The requested planning workspace page or record route does not exist.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
      >
        Return to Dashboard
      </Link>
    </main>
  );
}
