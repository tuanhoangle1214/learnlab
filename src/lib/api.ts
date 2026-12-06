import type {
  Document,
  Subject,
  Lesson,
  KnowledgeMap,
  PracticeQuestion,
  PracticeSession,
  ProgressData,
  TutorSession,
  TutorMessage,
  User,
  ApiResponse,
  PaginatedResponse,
  UploadProgress,
} from '@/types';

const API_BASE = '/api';

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(
      errorData.message || `HTTP error! status: ${response.status}`,
      response.status,
      errorData
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

// Auth API
export const authApi = {
  login: (email: string, password: string) =>
    fetchApi<ApiResponse<{ user: User; token: string }>>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (email: string, password: string, name: string) =>
    fetchApi<ApiResponse<{ user: User; token: string }>>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    }),

  logout: () =>
    fetchApi<ApiResponse<void>>('/auth/logout', { method: 'POST' }),

  me: () => fetchApi<ApiResponse<User>>('/auth/me'),

  updatePreferences: (preferences: Partial<User['preferences']>) =>
    fetchApi<ApiResponse<User>>('/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify(preferences),
    }),
};

// Subjects API
export const subjectsApi = {
  list: (params?: { page?: number; pageSize?: number; search?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.pageSize) searchParams.set('pageSize', String(params.pageSize));
    if (params?.search) searchParams.set('search', params.search);
    return fetchApi<PaginatedResponse<Subject>>(`/subjects?${searchParams}`);
  },

  get: (id: string) => fetchApi<ApiResponse<Subject>>(`/subjects/${id}`),

  create: (data: Omit<Subject, 'id' | 'createdAt' | 'updatedAt'>) =>
    fetchApi<ApiResponse<Subject>>('/subjects', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<Subject>) =>
    fetchApi<ApiResponse<Subject>>(`/subjects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (id: string) =>
    fetchApi<ApiResponse<void>>(`/subjects/${id}`, { method: 'DELETE' }),
};

// Documents API
export const documentsApi = {
  list: (params?: {
    subjectId?: string;
    page?: number;
    pageSize?: number;
    status?: Document['status'];
    search?: string;
  }) => {
    const searchParams = new URLSearchParams();
    if (params?.subjectId) searchParams.set('subjectId', params.subjectId);
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.pageSize) searchParams.set('pageSize', String(params.pageSize));
    if (params?.status) searchParams.set('status', params.status);
    if (params?.search) searchParams.set('search', params.search);
    return fetchApi<PaginatedResponse<Document>>(`/documents?${searchParams}`);
  },

  get: (id: string) => fetchApi<ApiResponse<Document>>(`/documents/${id}`),

  upload: async (
    file: File,
    subjectId: string,
    onProgress?: (progress: number) => void
  ): Promise<Document> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('subjectId', subjectId);

    const response = await fetch(`${API_BASE}/documents/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new ApiError(errorData.message || 'Upload failed', response.status, errorData);
    }

    const data = await response.json();
    return data.data;
  },

  uploadWithProgress: (
    file: File,
    subjectId: string,
    onProgress: (progress: UploadProgress) => void
  ): Promise<Document> => {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('subjectId', subjectId);

      const xhr = new XMLHttpRequest();
      xhr.open('POST', `${API_BASE}/documents/upload`);

      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const progress = Math.round((event.loaded / event.total) * 100);
          onProgress({
            fileId: 'temp',
            fileName: file.name,
            progress,
            status: 'uploading',
          });
        }
      });

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const data = JSON.parse(xhr.responseText);
          onProgress({
            fileId: data.data.id,
            fileName: file.name,
            progress: 100,
            status: 'completed',
          });
          resolve(data.data);
        } else {
          const error = JSON.parse(xhr.responseText);
          onProgress({
            fileId: 'temp',
            fileName: file.name,
            progress: 0,
            status: 'error',
            error: error.message,
          });
          reject(new ApiError(error.message || 'Upload failed', xhr.status, error));
        }
      });

      xhr.addEventListener('error', () => {
        onProgress({
          fileId: 'temp',
          fileName: file.name,
          progress: 0,
          status: 'error',
          error: 'Network error',
        });
        reject(new ApiError('Network error', 0));
      });

      xhr.send(formData);
    });
  },

  delete: (id: string) =>
    fetchApi<ApiResponse<void>>(`/documents/${id}`, { method: 'DELETE' }),

  reprocess: (id: string) =>
    fetchApi<ApiResponse<Document>>(`/documents/${id}/reprocess`, { method: 'POST' }),

  getAnalysis: (id: string) => fetchApi<ApiResponse<Document['analysis']>>(`/documents/${id}/analysis`),

  getStructure: (id: string) => fetchApi<ApiResponse<Document['structure']>>(`/documents/${id}/structure`)
};

// Lessons API
export const lessonsApi = {
  list: (documentId: string) =>
    fetchApi<ApiResponse<Lesson[]>>(`/documents/${documentId}/lessons`),

  get: (id: string) => fetchApi<ApiResponse<Lesson>>(`/lessons/${id}`),

  generate: (documentId: string, topicId: string, mode: 'quick' | 'deep' | 'visual') =>
    fetchApi<ApiResponse<Lesson>>(`/documents/${documentId}/lessons/generate`, {
      method: 'POST',
      body: JSON.stringify({ topicId, mode }),
    }),

  update: (id: string, data: Partial<Lesson>) =>
    fetchApi<ApiResponse<Lesson>>(`/lessons/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),
};

// Knowledge Map API
export const knowledgeMapApi = {
  get: (documentId: string) => fetchApi<ApiResponse<KnowledgeMap>>(`/documents/${documentId}/knowledge-map`),

  generate: (documentId: string) =>
    fetchApi<ApiResponse<KnowledgeMap>>(`/documents/${documentId}/knowledge-map/generate`, {
      method: 'POST',
    }),

  updateLayout: (id: string, layout: KnowledgeMap['layout']) =>
    fetchApi<ApiResponse<KnowledgeMap>>(`/knowledge-maps/${id}/layout`, {
      method: 'PATCH',
      body: JSON.stringify({ layout }),
    }),
};

// Practice API
export const practiceApi = {
  generateQuestions: (documentId: string, params?: {
    lessonId?: string;
    count?: number;
    types?: PracticeQuestion['type'][];
    difficulties?: PracticeQuestion['difficulty'][];
  }) =>
    fetchApi<ApiResponse<PracticeQuestion[]>>(`/documents/${documentId}/questions/generate`, {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  startSession: (documentId: string, params?: {
    lessonId?: string;
    questionIds?: string[];
    mode?: PracticeSession['mode'];
  }) =>
    fetchApi<ApiResponse<PracticeSession>>(`/documents/${documentId}/practice/start`, {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  submitAnswer: (sessionId: string, questionId: string, answer: string | string[]) =>
    fetchApi<ApiResponse<{ isCorrect: boolean; explanation: string }>>(
      `/practice/${sessionId}/answer`,
      {
        method: 'POST',
        body: JSON.stringify({ questionId, answer }),
      }
    ),

  completeSession: (sessionId: string) =>
    fetchApi<ApiResponse<PracticeSession>>(`/practice/${sessionId}/complete`, {
      method: 'POST',
    }),

  getSessions: (documentId: string) =>
    fetchApi<ApiResponse<PracticeSession[]>>(`/documents/${documentId}/practice/sessions`),
};

// Tutor API
export const tutorApi = {
  createSession: (documentId: string) =>
    fetchApi<ApiResponse<TutorSession>>(`/documents/${documentId}/tutor/start`, {
      method: 'POST',
    }),

  sendMessage: (sessionId: string, message: string) =>
    fetchApi<ApiResponse<TutorMessage>>(`/tutor/${sessionId}/message`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),

  getSessions: (documentId: string) =>
    fetchApi<ApiResponse<TutorSession[]>>(`/documents/${documentId}/tutor/sessions`),

  getSession: (id: string) => fetchApi<ApiResponse<TutorSession>>(`/tutor/${id}`),
};

// Progress API
export const progressApi = {
  get: (subjectId?: string) => {
    const params = subjectId ? `?subjectId=${subjectId}` : '';
    return fetchApi<ApiResponse<ProgressData>>(`/progress${params}`);
  },

  getTopicProgress: (documentId: string) =>
    fetchApi<ApiResponse<ProgressData['topicsStudied']>>(`/documents/${documentId}/progress/topics`),

  updateTopicProgress: (topicId: string, data: { masteryLevel?: number; timeSpent?: number }) =>
    fetchApi<ApiResponse<void>>(`/progress/topics/${topicId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  getRecommendations: (subjectId?: string) => {
    const params = subjectId ? `?subjectId=${subjectId}` : '';
    return fetchApi<ApiResponse<ProgressData['nextRecommendations']>>(`/progress/recommendations${params}`);
  },

  getAchievements: () => fetchApi<ApiResponse<ProgressData['achievements']>>('/progress/achievements'),
};

// Visualizations API
export const visualizationsApi = {
  getTypes: () => fetchApi<ApiResponse<{ type: string; name: string; description: string }[]>>('/visualizations/types'),

  generate: (documentId: string, conceptId: string, type: string) =>
    fetchApi<ApiResponse<{ component: string; config: Record<string, unknown>; data?: unknown }>>(
      `/documents/${documentId}/visualizations/generate`,
      {
        method: 'POST',
        body: JSON.stringify({ conceptId, type }),
      }
    ),

  getSimulation: (documentId: string, conceptId: string) =>
    fetchApi<ApiResponse<{ component: string; config: Record<string, unknown> }>>(
      `/documents/${documentId}/simulations/${conceptId}`
    ),
};

// Search API
export const searchApi = {
  documents: (query: string, subjectId?: string) => {
    const params = new URLSearchParams({ q: query });
    if (subjectId) params.set('subjectId', subjectId);
    return fetchApi<ApiResponse<Document[]>>(`/search/documents?${params}`);
  },

  content: (query: string, documentId: string) =>
    fetchApi<ApiResponse<{ page: number; snippet: string; context: string }[]>>(
      `/search/content?${new URLSearchParams({ q: query, documentId })}`
    ),
};

// Export all APIs
export const api = {
  auth: authApi,
  subjects: subjectsApi,
  documents: documentsApi,
  lessons: lessonsApi,
  knowledgeMap: knowledgeMapApi,
  practice: practiceApi,
  tutor: tutorApi,
  progress: progressApi,
  visualizations: visualizationsApi,
  search: searchApi,
};

export { ApiError };