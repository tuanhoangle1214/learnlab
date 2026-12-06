'use client';

import { Suspense } from 'react';
import { SettingsContent } from './SettingsContent';

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="flex h-64 items-center justify-center">Đang tải cài đặt...</div>}>
      <SettingsContent />
    </Suspense>
  );
}