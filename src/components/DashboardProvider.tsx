'use client';

import { ReactNode, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useDocumentStore, useSubjectStore, useLearningStore, useProgressStore, useTutorStore, useNotificationStore } from '@/lib/store';

export function DashboardProvider({ children }: { children: ReactNode }) {
  const { data: session, status } = useSession();
  const fetchDocuments = useDocumentStore((state) => state.fetchDocuments);
  const fetchSubjects = useSubjectStore((state) => state.fetchSubjects);
  const fetchLessons = useLearningStore((state) => state.fetchLessons);
  const fetchProgress = useProgressStore((state) => state.fetchProgress);
  const fetchAchievements = useProgressStore((state) => state.fetchAchievements);
  const fetchTutorSessions = useTutorStore((state) => state.fetchSessions);
  const fetchNotifications = useNotificationStore((state) => state.fetchNotifications);

  // Track if we've already fetched for this session
  const hasFetched = useSession();

  useEffect(() => {
    if (status === 'authenticated' && session?.user) {
      // Fetch all user data in parallel
      const fetchAllData = async () => {
        await Promise.all([
          fetchDocuments(),
          fetchSubjects(),
          fetchLessons(),
          fetchProgress(),
          fetchAchievements(),
          fetchTutorSessions(),
          fetchNotifications(),
        ]);
      };

      fetchAllData();
    }
  }, [status, session, fetchDocuments, fetchSubjects, fetchLessons, fetchProgress, fetchAchievements, fetchTutorSessions, fetchNotifications]);

  // Don't render children until session is loaded
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Đang tải dữ liệu...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}