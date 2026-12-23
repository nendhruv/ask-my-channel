'use client';

import { useEffect } from 'react';
import { finishSignIn } from '@tensorpass/aiconnect/callback';

export function FinishSignIn() {
  useEffect(() => {
    void finishSignIn();
  }, []);
  return <p className="signing-in">Finishing sign in…</p>;
}
