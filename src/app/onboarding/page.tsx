'use client';

import { OnboardingFlow } from '@/features/onboarding/onboarding-flow';
import { useWatchflow } from '@/lib/store';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function OnboardingPage() {
  const { data, hydrated } = useWatchflow();
  const router = useRouter();

  useEffect(() => {
    if (hydrated && data.onboarded) {
      router.replace('/');
    }
  }, [data.onboarded, hydrated, router]);

  if (!hydrated) {
    return <div className="py-20 text-center text-muted">Carregando…</div>;
  }

  return <OnboardingFlow />;
}
