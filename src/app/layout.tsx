import type { Metadata } from 'next';
import { MotionConfig } from 'framer-motion';
import { CaseWorkspaceProvider } from '@/components/CaseWorkspaceContext';
import './globals.css';

export const metadata: Metadata = {
  title: 'ContradictIQ AI | Cross-Statement Contradiction Detection (FOR07)',
  description:
    'Explainable forensic intelligence workspace for comparing fictional statements, extracting structured claims, and supporting human review.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-obsidian text-ink antialiased selection:bg-primary/40 selection:text-white">
        <MotionConfig reducedMotion="user">
          <CaseWorkspaceProvider>{children}</CaseWorkspaceProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
