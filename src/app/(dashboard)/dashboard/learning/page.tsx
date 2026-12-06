'use client';

import { Suspense } from 'react';
import { LearningContent } from './LearningContent';

export default function LearningPage() {
  return (
    <Suspense fallback={<div className="flex h-[calc(100vh-5rem)] items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-2 border-primary-500 border-t-transparent" /></div>}>
      <LearningContent />
    </Suspense>
  );
}