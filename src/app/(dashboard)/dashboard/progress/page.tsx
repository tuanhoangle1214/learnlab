'use client';

import { Suspense } from 'react';
import { ProgressContent } from './ProgressContent';

export default function ProgressPage() {
  return (
    <Suspense fallback={<div className="flex h-64 items-center justify-center">Đang tải tiến độ...</div>}>
      <ProgressContent />
    </Suspense>
  );
}