import './globals.css';
import Navbar from '@/components/Navbar';
import { MotionProvider } from '@/components/MotionProvider';
import Link from 'next/link';
import { Inter, JetBrains_Mono } from 'next/font/google';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata = {
  title: 'JobFit — Resume Matching & ATS Diagnostics',
  description:
    'Deterministic hybrid resume-to-job matching (BM25 + 256-dim TF-IDF vectors + RRF), 4-pillar ATS compliance scoring, and live official job feeds.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme="cream-maroon"
      className={`${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-carbon-950 text-zinc-100 font-sans">
        <MotionProvider>
          <Navbar />
          <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
            {children}
          </main>
        </MotionProvider>
        <footer className="border-t border-carbon-800 bg-carbon-950 py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
            <p>
              © {new Date().getFullYear()} JobFit — Hybrid BM25 + Vector RRF Retrieval &amp; 4-Pillar ATS Diagnostics
            </p>
            <div className="flex items-center gap-5">
              <Link href="/dashboard" className="hover:text-zinc-200 transition-colors">
                Workspace
              </Link>
              <Link href="/ats-checker" className="hover:text-zinc-200 transition-colors">
                ATS Audit
              </Link>
              <Link href="/projects" className="hover:text-zinc-200 transition-colors">
                Projects
              </Link>
              <Link href="/history" className="hover:text-zinc-200 transition-colors">
                History
              </Link>
              <Link href="/docs" className="hover:text-zinc-200 transition-colors">
                Documentation
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
