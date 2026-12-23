import type { Metadata } from 'next';
import { FinishSignIn } from '@/components/FinishSignIn';

export const metadata: Metadata = { title: 'Signing in', robots: { index: false } };

export default function Page() {
  return <FinishSignIn />;
}
