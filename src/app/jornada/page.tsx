import type { Metadata } from 'next';
import { JourneyScreen } from '@/features/journey/journey-screen';

export const metadata: Metadata = { title: 'Jornada' };

export default function JourneyPage() {
  return <JourneyScreen />;
}
