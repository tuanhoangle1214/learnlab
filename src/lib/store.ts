import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  User,
  UserPreferences,
  Subject,
  Document,
  Lesson,
  KnowledgeMap,
  PracticeSession,
  ProgressData,
  TutorSession,
  Notification,
  Achievement,
} from '@/types';

// API base URL
const API_BASE = '/api/user';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
  updateUser: (user: Partial<User>) => void;
  setLoading: (loading: boolean) => void;
}

interface UIState {
  theme: 'light' | 'dark' | 'system';
  sidebarOpen: boolean;
  mobileMenuOpen: boolean;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  toggleTheme: () => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  toggleMobileMenu: () => void;
  setMobileMenuOpen: (open: boolean) => void;
}

interface DocumentState {
  documents: Document[];
  currentDocument: Document | null;
  uploadProgress: Record<string, number>;
  isProcessing: boolean;
  isLoading: boolean;
  setDocuments: (docs: Document[]) => void;
  addDocument: (doc: Document) => void;
  updateDocument: (id: string, updates: Partial<Document>) => void;
  removeDocument: (id: string) => void;
  setCurrentDocument: (doc: Document | null) => void;
  setUploadProgress: (fileId: string, progress: number) => void;
  setProcessing: (processing: boolean) => void;
  setLoading: (loading: boolean) => void;
  fetchDocuments: (params?: { subjectId?: string; status?: string; limit?: number; offset?: number }) => Promise<void>;
}

interface SubjectState {
  subjects: Subject[];
  currentSubject: Subject | null;
  isLoading: boolean;
  setSubjects: (subjects: Subject[]) => void;
  addSubject: (subject: Subject) => void;
  updateSubject: (id: string, updates: Partial<Subject>) => void;
  removeSubject: (id: string) => void;
  setCurrentSubject: (subject: Subject | null) => void;
  setLoading: (loading: boolean) => void;
  fetchSubjects: () => Promise<void>;
}

interface LearningState {
  currentLesson: Lesson | null;
  lessons: Lesson[];
  learningMode: 'quick' | 'deep' | 'visual';
  isLoading: boolean;
  setCurrentLesson: (lesson: Lesson | null) => void;
  setLessons: (lessons: Lesson[]) => void;
  addLesson: (lesson: Lesson) => void;
  updateLesson: (id: string, updates: Partial<Lesson>) => void;
  setLearningMode: (mode: 'quick' | 'deep' | 'visual') => void;
  setLoading: (loading: boolean) => void;
  fetchLessons: (params?: { subjectId?: string; documentId?: string; limit?: number; offset?: number }) => Promise<void>;
}

interface KnowledgeMapState {
  currentMap: KnowledgeMap | null;
  maps: KnowledgeMap[];
  setCurrentMap: (map: KnowledgeMap | null) => void;
  setMaps: (maps: KnowledgeMap[]) => void;
  addMap: (map: KnowledgeMap) => void;
  updateMap: (id: string, updates: Partial<KnowledgeMap>) => void;
}

interface PracticeState {
  currentSession: PracticeSession | null;
  sessions: PracticeSession[];
  questionIndex: number;
  setCurrentSession: (session: PracticeSession | null) => void;
  setSessions: (sessions: PracticeSession[]) => void;
  addSession: (session: PracticeSession) => void;
  updateSession: (id: string, updates: Partial<PracticeSession>) => void;
  setQuestionIndex: (index: number) => void;
  answerQuestion: (questionId: string, answer: string | string[], isCorrect: boolean, timeSpent: number) => void;
}

interface ProgressState {
  progress: ProgressData | null;
  achievements: Achievement[];
  isLoading: boolean;
  setProgress: (progress: ProgressData | null) => void;
  updateTopicProgress: (topicId: string, updates: Partial<ProgressData['topicsStudied'][0]>) => void;
  addAchievement: (achievement: Achievement) => void;
  setAchievements: (achievements: Achievement[]) => void;
  setLoading: (loading: boolean) => void;
  fetchProgress: () => Promise<void>;
  fetchAchievements: () => Promise<void>;
}

interface TutorState {
  currentSession: TutorSession | null;
  sessions: TutorSession[];
  isTyping: boolean;
  isLoading: boolean;
  setCurrentSession: (session: TutorSession | null) => void;
  setSessions: (sessions: TutorSession[]) => void;
  addMessage: (sessionId: string, message: TutorSession['messages'][0]) => void;
  setTyping: (typing: boolean) => void;
  setLoading: (loading: boolean) => void;
  fetchSessions: (params?: { subjectId?: string; documentId?: string; limit?: number; offset?: number }) => Promise<void>;
}

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  setNotifications: (notifications: Notification[]) => void;
  addNotification: (notification: Notification) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  setLoading: (loading: boolean) => void;
  fetchNotifications: (params?: { unreadOnly?: boolean; limit?: number; offset?: number }) => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      login: async (email: string, password: string) => {
        set({ isLoading: true });
        await new Promise(resolve => setTimeout(resolve, 1000));
        const user: User = {
          id: '1',
          email,
          name: email.split('@')[0],
          createdAt: new Date(),
          preferences: {
            theme: 'system',
            language: 'vi',
            learningMode: 'deep',
            notifications: true,
            spacedRepetition: true,
          },
        };
        set({ user, isAuthenticated: true, isLoading: false });
      },
      register: async (email: string, password: string, name: string) => {
        set({ isLoading: true });
        await new Promise(resolve => setTimeout(resolve, 1000));
        const user: User = {
          id: '1',
          email,
          name,
          createdAt: new Date(),
          preferences: {
            theme: 'system',
            language: 'vi',
            learningMode: 'deep',
            notifications: true,
            spacedRepetition: true,
          },
        };
        set({ user, isAuthenticated: true, isLoading: false });
      },
      logout: () => set({ user: null, isAuthenticated: false }),
      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),
      setLoading: (loading) => set({ isLoading: loading }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    }
  )
);

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      theme: 'system',
      sidebarOpen: true,
      mobileMenuOpen: false,
      setTheme: (theme) => {
        set({ theme });
        if (typeof window !== 'undefined') {
          if (theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }
      },
      toggleTheme: () => {
        const currentTheme = get().theme;
        const themes: ('light' | 'dark' | 'system')[] = ['light', 'dark', 'system'];
        const nextIndex = (themes.indexOf(currentTheme) + 1) % themes.length;
        const nextTheme = themes[nextIndex];
        get().setTheme(nextTheme);
      },
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      toggleMobileMenu: () => set((state) => ({ mobileMenuOpen: !state.mobileMenuOpen })),
      setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
    }),
    {
      name: 'ui-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
);

export const useDocumentStore = create<DocumentState>((set) => ({
  documents: [],
  currentDocument: null,
  uploadProgress: {},
  isProcessing: false,
  isLoading: false,
  setDocuments: (documents) => set({ documents }),
  addDocument: (doc) => set((state) => ({ documents: [doc, ...state.documents] })),
  updateDocument: (id, updates) =>
    set((state) => ({
      documents: state.documents.map((d) => (d.id === id ? { ...d, ...updates } : d)),
      currentDocument: state.currentDocument?.id === id ? { ...state.currentDocument, ...updates } : state.currentDocument,
    })),
  removeDocument: (id) =>
    set((state) => ({
      documents: state.documents.filter((d) => d.id !== id),
      currentDocument: state.currentDocument?.id === id ? null : state.currentDocument,
    })),
  setCurrentDocument: (doc) => set({ currentDocument: doc }),
  setUploadProgress: (fileId, progress) =>
    set((state) => ({ uploadProgress: { ...state.uploadProgress, [fileId]: progress } })),
  setProcessing: (processing) => set({ isProcessing: processing }),
  setLoading: (loading) => set({ isLoading: loading }),
  fetchDocuments: async (params) => {
    set({ isLoading: true });
    try {
      const searchParams = new URLSearchParams();
      if (params?.subjectId) searchParams.set('subjectId', params.subjectId);
      if (params?.status) searchParams.set('status', params.status);
      if (params?.limit) searchParams.set('limit', params.limit.toString());
      if (params?.offset) searchParams.set('offset', params.offset.toString());

      const response = await fetch(`${API_BASE}/documents?${searchParams.toString()}`);
      const data = await response.json();
      if (data.success) {
        set({ documents: data.documents, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      console.error('Fetch documents error:', error);
      set({ isLoading: false });
    }
  },
}));

export const useSubjectStore = create<SubjectState>((set) => ({
  subjects: [],
  currentSubject: null,
  isLoading: false,
  setSubjects: (subjects) => set({ subjects }),
  addSubject: (subject) => set((state) => ({ subjects: [subject, ...state.subjects] })),
  updateSubject: (id, updates) =>
    set((state) => ({
      subjects: state.subjects.map((s) => (s.id === id ? { ...s, ...updates } : s)),
      currentSubject: state.currentSubject?.id === id ? { ...state.currentSubject, ...updates } : state.currentSubject,
    })),
  removeSubject: (id) =>
    set((state) => ({
      subjects: state.subjects.filter((s) => s.id !== id),
      currentSubject: state.currentSubject?.id === id ? null : state.currentSubject,
    })),
  setCurrentSubject: (subject) => set({ currentSubject: subject }),
  setLoading: (loading) => set({ isLoading: loading }),
  fetchSubjects: async () => {
    set({ isLoading: true });
    try {
      const response = await fetch(`${API_BASE}/subjects`);
      const data = await response.json();
      if (data.success) {
        set({ subjects: data.subjects, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      console.error('Fetch subjects error:', error);
      set({ isLoading: false });
    }
  },
}));

export const useLearningStore = create<LearningState>((set) => ({
  currentLesson: null,
  lessons: [],
  learningMode: 'deep',
  isLoading: false,
  setCurrentLesson: (lesson) => set({ currentLesson: lesson }),
  setLessons: (lessons) => set({ lessons }),
  addLesson: (lesson) => set((state) => ({ lessons: [lesson, ...state.lessons] })),
  updateLesson: (id, updates) =>
    set((state) => ({
      lessons: state.lessons.map((l) => (l.id === id ? { ...l, ...updates } : l)),
      currentLesson: state.currentLesson?.id === id ? { ...state.currentLesson, ...updates } : state.currentLesson,
    })),
  setLearningMode: (mode) => set({ learningMode: mode }),
  setLoading: (loading) => set({ isLoading: loading }),
  fetchLessons: async (params) => {
    set({ isLoading: true });
    try {
      const searchParams = new URLSearchParams();
      if (params?.subjectId) searchParams.set('subjectId', params.subjectId);
      if (params?.documentId) searchParams.set('documentId', params.documentId);
      if (params?.limit) searchParams.set('limit', params.limit.toString());
      if (params?.offset) searchParams.set('offset', params.offset.toString());

      const response = await fetch(`${API_BASE}/lessons?${searchParams.toString()}`);
      const data = await response.json();
      if (data.success) {
        set({ lessons: data.lessons, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      console.error('Fetch lessons error:', error);
      set({ isLoading: false });
    }
  },
}));

export const useKnowledgeMapStore = create<KnowledgeMapState>((set) => ({
  currentMap: null,
  maps: [],
  setCurrentMap: (map) => set({ currentMap: map }),
  setMaps: (maps) => set({ maps }),
  addMap: (map) => set((state) => ({ maps: [map, ...state.maps] })),
  updateMap: (id, updates) =>
    set((state) => ({
      maps: state.maps.map((m) => (m.id === id ? { ...m, ...updates } : m)),
      currentMap: state.currentMap?.id === id ? { ...state.currentMap, ...updates } : state.currentMap,
    })),
}));

export const usePracticeStore = create<PracticeState>((set) => ({
  currentSession: null,
  sessions: [],
  questionIndex: 0,
  setCurrentSession: (session) => set({ currentSession: session, questionIndex: 0 }),
  setSessions: (sessions) => set({ sessions }),
  addSession: (session) => set((state) => ({ sessions: [session, ...state.sessions] })),
  updateSession: (id, updates) =>
    set((state) => ({
      sessions: state.sessions.map((s) => (s.id === id ? { ...s, ...updates } : s)),
      currentSession: state.currentSession?.id === id ? { ...state.currentSession, ...updates } : state.currentSession,
    })),
  setQuestionIndex: (index) => set({ questionIndex: index }),
  answerQuestion: (questionId, answer, isCorrect, timeSpent) =>
    set((state) => {
      if (!state.currentSession) return state;
      const existingAnswer = state.currentSession.answers.find((a) => a.questionId === questionId);
      const answers = existingAnswer
        ? state.currentSession.answers.map((a) =>
            a.questionId === questionId ? { ...a, answer, isCorrect, timeSpent, attempts: a.attempts + 1 } : a
          )
        : [...state.currentSession.answers, { questionId, answer, isCorrect, timeSpent, attempts: 1 }];
      const correctCount = answers.filter((a) => a.isCorrect).length;
      const score = Math.round((correctCount / state.currentSession.questions.length) * 100);
      return {
        currentSession: {
          ...state.currentSession,
          answers,
          score,
        },
      };
    }),
}));

export const useProgressStore = create<ProgressState>()(
  persist(
    (set) => ({
      progress: null,
      achievements: [],
      isLoading: false,
      setProgress: (progress) => set({ progress }),
      updateTopicProgress: (topicId, updates) =>
        set((state) => ({
          progress: state.progress
            ? {
                ...state.progress,
                topicsStudied: state.progress.topicsStudied.map((t) =>
                  t.topicId === topicId ? { ...t, ...updates } : t
                ),
              }
            : null,
        })),
      addAchievement: (achievement) =>
        set((state) => ({ achievements: [achievement, ...state.achievements] })),
      setAchievements: (achievements) => set({ achievements }),
      setLoading: (loading) => set({ isLoading: loading }),
      fetchProgress: async () => {
        set({ isLoading: true });
        try {
          const response = await fetch(`${API_BASE}/progress`);
          const data = await response.json();
          if (data.success) {
            set({ progress: data.progress, isLoading: false });
          } else {
            set({ isLoading: false });
          }
        } catch (error) {
          console.error('Fetch progress error:', error);
          set({ isLoading: false });
        }
      },
      fetchAchievements: async () => {
        set({ isLoading: true });
        try {
          const response = await fetch(`${API_BASE}/achievements`);
          const data = await response.json();
          if (data.success) {
            set({ achievements: data.achievements, isLoading: false });
          } else {
            set({ isLoading: false });
          }
        } catch (error) {
          console.error('Fetch achievements error:', error);
          set({ isLoading: false });
        }
      },
    }),
    {
      name: 'progress-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ progress: state.progress, achievements: state.achievements }),
    }
  )
);

export const useTutorStore = create<TutorState>((set) => ({
  currentSession: null,
  sessions: [],
  isTyping: false,
  isLoading: false,
  setCurrentSession: (session) => set({ currentSession: session }),
  setSessions: (sessions) => set({ sessions }),
  addMessage: (sessionId, message) =>
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === sessionId ? { ...s, messages: [...s.messages, message], updatedAt: new Date() } : s
      ),
      currentSession:
        state.currentSession?.id === sessionId
          ? { ...state.currentSession, messages: [...state.currentSession.messages, message], updatedAt: new Date() }
          : state.currentSession,
    })),
  setTyping: (typing) => set({ isTyping: typing }),
  setLoading: (loading) => set({ isLoading: loading }),
  fetchSessions: async (params) => {
    set({ isLoading: true });
    try {
      const searchParams = new URLSearchParams();
      if (params?.subjectId) searchParams.set('subjectId', params.subjectId);
      if (params?.documentId) searchParams.set('documentId', params.documentId);
      if (params?.limit) searchParams.set('limit', params.limit.toString());
      if (params?.offset) searchParams.set('offset', params.offset.toString());

      const response = await fetch(`${API_BASE}/tutor-sessions?${searchParams.toString()}`);
      const data = await response.json();
      if (data.success) {
        set({ sessions: data.sessions, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      console.error('Fetch tutor sessions error:', error);
      set({ isLoading: false });
    }
  },
}));

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  setNotifications: (notifications) => set({ notifications, unreadCount: notifications.filter((n) => !n.read).length }),
  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadCount: state.unreadCount + (notification.read ? 0 : 1),
    })),
  markAsRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
      unreadCount: Math.max(0, state.unreadCount - 1),
    })),
  markAllAsRead: () =>
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
      unreadCount: 0,
    })),
  removeNotification: (id) =>
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
      unreadCount: state.notifications.find((n) => n.id === id)?.read ? state.unreadCount : state.unreadCount - 1,
    })),
  setLoading: (loading) => set({ isLoading: loading }),
  fetchNotifications: async (params) => {
    set({ isLoading: true });
    try {
      const searchParams = new URLSearchParams();
      if (params?.unreadOnly) searchParams.set('unreadOnly', 'true');
      if (params?.limit) searchParams.set('limit', params.limit.toString());
      if (params?.offset) searchParams.set('offset', params.offset.toString());

      const response = await fetch(`${API_BASE}/notifications?${searchParams.toString()}`);
      const data = await response.json();
      if (data.success) {
        set({ notifications: data.notifications, unreadCount: data.unreadCount, isLoading: false });
      } else {
        set({ isLoading: false });
      }
    } catch (error) {
      console.error('Fetch notifications error:', error);
      set({ isLoading: false });
    }
  },
}));

// Initialize theme on client
if (typeof window !== 'undefined') {
  const storedTheme = localStorage.getItem('ui-storage');
  if (storedTheme) {
    try {
      const { state } = JSON.parse(storedTheme);
      if (state.theme === 'dark' || (state.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
        document.documentElement.classList.add('dark');
      }
    } catch {}
  }
}