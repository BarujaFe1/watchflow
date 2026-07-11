'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { TodayScreen } from '@/features/today/today-screen';
import { useWatchflow } from '@/lib/store';

export default function HomePage() {
  const { data, hydrated } = useWatchflow();
  const router = useRouter();

  useEffect(() => {
    if (hydrated && !data.onboarded) {
      router.replace('/onboarding');
    }
  }, [data.onboarded, hydrated, router]);

  if (!hydrated || !data.onboarded) {
    return <div className="py-20 text-center text-muted">Preparando…</div>;
  }

  return <TodayScreen />;
}
