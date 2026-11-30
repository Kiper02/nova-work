import type { Metadata } from 'next';
import type * as React from 'react';
import { QueryProvider } from '../shared/query/query-provider';
import { Toaster } from '../shared/ui/toaster';
import './globals.css';

export const metadata: Metadata = {
  title: 'Nova Work',
  description: 'Session-authenticated payments workspace',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>): React.JSX.Element {
  return (
    <html lang="en">
      <body>
        <QueryProvider>{children}</QueryProvider>
        <Toaster />
      </body>
    </html>
  );
}
