import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Public_Sans, IBM_Plex_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-plus-jakarta',
});

const publicSans = Public_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-public-sans',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
});

export const metadata: Metadata = {
  title: 'Tower1 Planning Studio',
  description:
    'File-backed Next.js game planning, creative exploration, relationship validation, and visual review studio for Tower1.',
  openGraph: {
    title: 'Tower1 Planning Studio',
    description:
      'File-backed Next.js game planning, creative exploration, relationship validation, and visual review studio for Tower1.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${publicSans.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-screen bg-[#F8F9FA] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100 dark:tracking-[0.01em] antialiased selection:bg-blue-600/20">
        {children}
      </body>
    </html>
  );
}
