'use client';

import { ProblemPage } from '@/components/layout/ProblemPage';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <ProblemPage onRetry={reset} />;
}
