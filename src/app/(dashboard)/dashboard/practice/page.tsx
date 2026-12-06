'use client';

import { Suspense } from 'react';
import { PracticeContent } from './PracticeContent';

export default function PracticePage() {
  return (
    <Suspense fallback={<div className="flex h-[calc(100vh-5rem)] items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-2 border-primary-500 border-t-transparent" /></div>}>
      <PracticeContent />
    </Suspense>
  );
}