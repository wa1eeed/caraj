import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '@caraj/ui/tokens.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'كراج — منصة خدمات المركبات',
  description: 'منصة واحدة لكل أطراف رحلة المركبة في السعودية: نقل، تخزين، مزادات، نقل ملكية.',
};

// Brand fonts (IBM Plex Sans Arabic, Readex Pro) by their real family names, as in
// the design. Self-hosting via next/font is a Phase 8 refinement (see NOTES).
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Readex+Pro:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
