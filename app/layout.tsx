import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Noty — Personal Task Workspace',
  description: 'A focused personal task manager with private per-user workspaces.',
  openGraph: {
    title: 'Noty — Personal Task Workspace',
    description: 'A focused personal task manager with private per-user workspaces.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Noty — Personal Task Workspace',
    description: 'A focused personal task manager with private per-user workspaces.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body
        className="font-sans bg-[#F8FAFC] text-[#0F172A] antialiased selection:bg-[#0F172A] selection:text-white"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
