import type { Metadata } from 'next';
import { Schibsted_Grotesk } from 'next/font/google';
import '@tensorpass/aiconnect-react/styles.css';
import './globals.css';
import { channel } from '@/lib/library';

const sans = Schibsted_Grotesk({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: `Ask ${channel.firstName}'s channel`,
  description: `Ask a question and get the answer from ${channel.name}'s YouTube videos, with the exact second it was said.`,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-aic-theme="auto" className={sans.variable}>
      <body>{children}</body>
    </html>
  );
}
