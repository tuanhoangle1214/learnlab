export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  createdAt: Date;
  preferences: UserPreferences;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: 'vi' | 'en';
  learningMode: 'quick' | 'deep' | 'visual';
  notifications: boolean;
  spacedRepetition: boolean;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  description: string;
  color: string;
  icon: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Document {
  id: string;
  subjectId: string;
  userId: string;
  title: string;
  originalName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  pageCount: number;
  status: DocumentStatus;
  extractedText?: string;
  structure?: DocumentStructure;
  analysis?: DocumentAnalysis;
  createdAt: Date;
  updatedAt: Date;
  processedAt?: Date;
}

export type DocumentStatus =
  | 'uploading'
  | 'uploaded'
  | 'processing'
  | 'processed'
  | 'failed'
  | 'archived';

export interface DocumentStructure {
  chapters: Chapter[];
  totalPages: number;
  extractedImages: ExtractedImage[];
  extractedTables: ExtractedTable[];
  extractedFormulas: ExtractedFormula[];
}

export interface Chapter {
  id: string;
  title: string;
  pageStart: number;
  pageEnd: number;
  sections: Section[];
  order: number;
}

export interface Section {
  id: string;
  title: string;
  pageStart: number;
  pageEnd: number;
  content: string;
  keyConcepts: KeyConcept[];
  formulas: ExtractedFormula[];
  images: ExtractedImage[];
  order: number;
}

export interface KeyConcept {
  id: string;
  title: string;
  description: string;
  type: 'definition' | 'theorem' | 'formula' | 'concept' | 'example' | 'proof';
  importance: 'high' | 'medium' | 'low';
  pageRef: number;
  prerequisites: string[];
}

export interface ExtractedImage {
  id: string;
  page: number;
  bbox: BoundingBox;
  caption?: string;
  type: 'diagram' | 'chart' | 'illustration' | 'photo' | 'formula' | 'table';
  path: string;
}

export interface ExtractedTable {
  id: string;
  page: number;
  bbox: BoundingBox;
  headers: string[];
  rows: string[][];
  caption?: string;
}

export interface ExtractedFormula {
  id: string;
  page: number;
  latex: string;
  context?: string;
  type: 'inline' | 'display';
  bbox: BoundingBox;
}

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DocumentAnalysis {
  summary: string;
  subject: string;
  topics: TopicAnalysis[];
  keyFormulas: KeyFormula[];
  keyDefinitions: KeyDefinition[];
  prerequisites: string[];
  visualizableConcepts: VisualizableConcept[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedStudyTime: number; // minutes
}

export interface TopicAnalysis {
  id: string;
  title: string;
  description: string;
  chapterRef: string;
  sectionRefs: string[];
  keyConcepts: string[];
  difficulty: 'easy' | 'medium' | 'hard';
  estimatedTime: number;
}

export interface KeyFormula {
  id: string;
  latex: string;
  name: string;
  description: string;
  variables: FormulaVariable[];
  pageRef: number;
  sectionRef: string;
}

export interface FormulaVariable {
  symbol: string;
  name: string;
  unit?: string;
  description: string;
}

export interface KeyDefinition {
  id: string;
  term: string;
  definition: string;
  pageRef: number;
  sectionRef: string;
}

export interface VisualizableConcept {
  id: string;
  title: string;
  description: string;
  type: VisualizationType;
  chapterRef: string;
  sectionRef: string;
  complexity: 'simple' | 'medium' | 'complex';
  suggestedTools: string[];
}

export type VisualizationType =
  | 'mindmap'
  | 'flowchart'
  | 'chart'
  | 'diagram2d'
  | 'diagram3d'
  | 'simulation'
  | 'animation'
  | 'virtual-experiment'
  | 'parameter-graph'
  | 'molecular-model'
  | 'circuit-diagram'
  | 'vector-field'
  | 'phase-portrait';

export interface Lesson {
  id: string;
  documentId: string;
  topicId: string;
  title: string;
  objectives: LearningObjective[];
  prerequisites: string[];
  sections: LessonSection[];
  mode: LearningMode;
  createdAt: Date;
  updatedAt: Date;
}

export type LearningMode = 'quick' | 'deep' | 'visual';

export interface LearningObjective {
  id: string;
  description: string;
  bloomLevel: 'remember' | 'understand' | 'apply' | 'analyze' | 'evaluate' | 'create';
}

export interface LessonSection {
  id: string;
  type: LessonSectionType;
  title: string;
  content: string;
  order: number;
  estimatedTime: number;
  formulas?: string[];
  visualizations?: Visualization[];
  interactiveElements?: InteractiveElement[];
}

export type LessonSectionType =
  | 'objectives'
  | 'prerequisites'
  | 'concept'
  | 'essence'
  | 'formulas'
  | 'illustration'
  | 'basic-example'
  | 'application-example'
  | 'common-mistakes'
  | 'summary';

export interface Visualization {
  id: string;
  type: VisualizationType;
  title: string;
  description: string;
  config: Record<string, unknown>;
  data?: unknown;
  component?: string;
}

export interface InteractiveElement {
  id: string;
  type: 'simulation' | 'calculator' | 'graph' | 'quiz' | 'flashcard';
  title: string;
  config: Record<string, unknown>;
}

export interface KnowledgeNode {
  id: string;
  documentId: string;
  title: string;
  type: 'concept' | 'formula' | 'definition' | 'theorem' | 'topic' | 'chapter';
  description: string;
  position: { x: number; y: number };
  connections: KnowledgeConnection[];
  metadata: Record<string, unknown>;
}

export interface KnowledgeConnection {
  targetId: string;
  type: 'prerequisite' | 'related' | 'derivation' | 'application' | 'example' | 'part-of';
  strength: number;
  label?: string;
}

export interface KnowledgeMap {
  id: string;
  documentId: string;
  nodes: KnowledgeNode[];
  edges: KnowledgeEdge[];
  layout: 'hierarchical' | 'force' | 'radial' | 'custom';
}

export interface KnowledgeEdge {
  id: string;
  source: string;
  target: string;
  type: KnowledgeConnection['type'];
  label?: string;
}

export interface PracticeQuestion {
  id: string;
  documentId: string;
  lessonId?: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  bloomLevel: BloomLevel;
  question: string;
  options?: QuestionOption[];
  correctAnswer: string | string[];
  explanation: string;
  reasoning: string;
  whyCorrect: string;
  whyIncorrect: Record<string, string>;
  relatedConcepts: string[];
  pageRef: number;
  sectionRef: string;
  isExtended: boolean;
  tags: string[];
  createdAt: Date;
}

export type QuestionType =
  | 'multiple-choice'
  | 'true-false'
  | 'fill-blank'
  | 'matching'
  | 'flashcard'
  | 'essay'
  | 'calculation'
  | 'application';

export type DifficultyLevel = 'recognition' | 'understanding' | 'application' | 'advanced';

export type BloomLevel = 'remember' | 'understand' | 'apply' | 'analyze' | 'evaluate' | 'create';

export interface QuestionOption {
  id: string;
  text: string;
  isCorrect: boolean;
  explanation?: string;
}

export interface PracticeSession {
  id: string;
  userId: string;
  documentId: string;
  lessonId?: string;
  questions: PracticeQuestion[];
  answers: UserAnswer[];
  score: number;
  startedAt: Date;
  completedAt?: Date;
  mode: 'practice' | 'quiz' | 'exam' | 'spaced-repetition';
}

export interface UserAnswer {
  questionId: string;
  answer: string | string[];
  isCorrect: boolean;
  timeSpent: number;
  attempts: number;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  references?: DocumentReference[];
  citations?: Citation[];
}

export interface DocumentReference {
  documentId: string;
  page: number;
  section: string;
  quote: string;
}

export interface Citation {
  documentId: string;
  page: number;
  text: string;
}

export interface TutorSession {
  id: string;
  userId: string;
  documentId: string;
  messages: TutorMessage[];
  context: TutorContext;
  createdAt: Date;
  updatedAt: Date;
}

export interface TutorContext {
  currentTopic?: string;
  currentLesson?: string;
  learningGoals: string[];
  weakAreas: string[];
}

export interface ProgressData {
  userId: string;
  documentId: string;
  subjectId: string;
  topicsStudied: TopicProgress[];
  totalStudyTime: number;
  sessionsCount: number;
  averageScore: number;
  streakDays: number;
  lastStudyDate: Date;
  strengths: string[];
  weaknesses: string[];
  nextRecommendations: Recommendation[];
  achievements: Achievement[];
}

export interface TopicProgress {
  topicId: string;
  topicTitle: string;
  status: 'not-started' | 'in-progress' | 'mastered' | 'needs-review';
  masteryLevel: number; // 0-100
  timeSpent: number;
  questionsAttempted: number;
  questionsCorrect: number;
  lastReviewed: Date;
  nextReviewDate: Date;
  reviewCount: number;
}

export interface Recommendation {
  type: 'review' | 'new-topic' | 'practice' | 'visualize' | 'deepen';
  topicId: string;
  topicTitle: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
  estimatedTime: number;
}

export interface SpacedRepetitionItem {
  id: string;
  userId: string;
  questionId: string;
  interval: number; // days
  easeFactor: number;
  repetitions: number;
  nextReview: Date;
  lastReview: Date;
  status: 'new' | 'learning' | 'review' | 'mastered';
}

export interface Notification {
  id: string;
  userId: string;
  type: 'study-reminder' | 'review-due' | 'achievement' | 'recommendation' | 'system';
  title: string;
  message: string;
  read: boolean;
  actionUrl?: string;
  createdAt: Date;
}

export interface Achievement {
  id: string;
  userId: string;
  type: 'streak' | 'mastery' | 'completion' | 'speed' | 'consistency';
  title: string;
  description: string;
  icon: string;
  earnedAt: Date;
  metadata: Record<string, unknown>;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface UploadProgress {
  fileId: string;
  fileName: string;
  progress: number;
  status: 'pending' | 'uploading' | 'processing' | 'completed' | 'error';
  error?: string;
}