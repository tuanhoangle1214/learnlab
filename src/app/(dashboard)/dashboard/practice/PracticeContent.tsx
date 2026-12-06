'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, CheckCircle, XCircle, AlertTriangle, Lightbulb, BookOpen, Zap, Target, RefreshCw, Flag, Heart } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Progress, CircularProgress } from '@/components/ui/Progress';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { Modal } from '@/components/ui/Modal';
import { usePracticeStore, useDocumentStore } from '@/lib/store';
import { cn, formatDuration, formatRelativeTime } from '@/lib/utils';
import { MarkdownRenderer } from '@/components/learning/MarkdownRenderer';
import { FormulaRenderer } from '@/components/learning/FormulaRenderer';
import type { PracticeQuestion, PracticeSession, QuestionOption } from '@/types';

const mockQuestions: PracticeQuestion[] = [
  {
    id: '1',
    documentId: '1',
    lessonId: '1',
    type: 'multiple-choice',
    difficulty: 'understanding',
    bloomLevel: 'understand',
    question: 'Cho chuỗi số aₙ = (3n² + 2n + 1) / (n² + 5). Giới hạn của chuỗi này khi n → ∞ là:',
    options: [
      { id: 'a', text: '0', isCorrect: false, explanation: 'Sai. Khi n → ∞, tử và mẫu cùng bậc 2, giới hạn là hệ số dẫn tử/hệ số dẫn mẫu = 3/1 = 3.' },
      { id: 'b', text: '3', isCorrect: true, explanation: 'Đúng. Chia tử và mẫu cho n²: (3 + 2/n + 1/n²) / (1 + 5/n²) → 3/1 = 3.' },
      { id: 'c', text: '∞', isCorrect: false, explanation: 'Sai. Chuỗi có giới hạn hữu hạn vì tử và mẫu cùng bậc.' },
      { id: 'd', text: 'Không tồn tại', isCorrect: false, explanation: 'Sai. Chuỗi này hội tụ.' },
    ],
    correctAnswer: 'b',
    explanation: 'Để tìm giới hạn của chuỗi số hữu tỉ khi n → ∞, ta chia tử và mẫu cho lũy thừa cao nhất của n (ở đây là n²).',
    reasoning: 'Áp dụng quy tắc: lim (P(n)/Q(n)) = a/b khi deg(P) = deg(Q), với a, b là hệ số dẫn.',
    whyCorrect: 'Hệ số dẫn tử là 3, hệ số dẫn mẫu là 1, nên giới hạn = 3/1 = 3.',
    whyIncorrect: {
      a: 'Chỉ đúng nếu bậc tử < bậc mẫu.',
      c: 'Chỉ đúng nếu bậc tử > bậc mẫu.',
      d: 'Chuỗi này hội tụ nên giới hạn tồn tại.',
    },
    relatedConcepts: ['Giới hạn chuỗi', 'Chuỗi số hữu tỉ', 'Quy tắc chia hệ số dẫn'],
    pageRef: 12,
    sectionRef: '2.1',
    isExtended: false,
    tags: ['giới hạn', 'chuỗi số', 'cơ bản'],
    createdAt: new Date(),
  },
  {
    id: '2',
    documentId: '1',
    lessonId: '1',
    type: 'true-false',
    difficulty: 'application',
    bloomLevel: 'apply',
    question: 'Mọi chuỗi số bị chặn đều hội tụ.',
    options: [
      { id: 'a', text: 'Đúng', isCorrect: false },
      { id: 'b', text: 'Sai', isCorrect: true },
    ],
    correctAnswer: 'b',
    explanation: 'Sai. Chuỗi bị chặn không nhất thiết hội tụ. Ví dụ: aₙ = (-1)ⁿ bị chặn (|aₙ| ≤ 1) nhưng không hội tụ.',
    reasoning: 'Điều kiện cần và đủ để chuỗi hội tụ là chuỗi Cauchy. Chuỗi đơn điệu và bị chặn thì mới hội tụ.',
    whyCorrect: 'Chuỗi (-1)ⁿ là phản ví dụ: bị chặn nhưng không hội tụ.',
    whyIncorrect: { a: 'Chỉ đúng thêm điều kiện chuỗi đơn điệu.' },
    relatedConcepts: ['Chuỗi bị chặn', 'Chuỗi hội tụ', 'Tiêu chuẩn Cauchy'],
    pageRef: 15,
    sectionRef: '2.2',
    isExtended: false,
    tags: ['hội tụ', 'bị chặn', 'phản ví dụ'],
    createdAt: new Date(),
  },
  {
    id: '3',
    documentId: '1',
    lessonId: '1',
    type: 'fill-blank',
    difficulty: 'advanced',
    bloomLevel: 'analyze',
    question: 'Định lý Cauchy nêu: Chuỗi số (aₙ) hội tụ ⇔ ∀ε > 0, ∃N ∈ ℕ: ∀m, n > N ⇒ |aₘ - aₙ| < _____.',
    correctAnswer: 'ε',
    explanation: 'Đây là tiêu chuẩn Cauchy cho tính hội tụ của chuỗi số. Khoảng cách giữa hai số hạng bất kỳ đủ xa đều nhỏ hơn ε.',
    reasoning: 'Tiêu chuẩn Cauchy không cần biết giới hạn trước, chỉ dùng tính chất nội tại của chuỗi.',
    whyCorrect: 'Định nghĩa chuẩn của tiêu chuẩn Cauchy.',
    whyIncorrect: {},
    relatedConcepts: ['Tiêu chuẩn Cauchy', 'Không gian hoàn chỉnh', 'Chuỗi Cauchy'],
    pageRef: 18,
    sectionRef: '2.3',
    isExtended: false,
    tags: ['Cauchy', 'tiêu chuẩn', 'hội tụ'],
    createdAt: new Date(),
  },
  {
    id: '4',
    documentId: '1',
    lessonId: '1',
    type: 'calculation',
    difficulty: 'application',
    bloomLevel: 'apply',
    question: 'Tính giới hạn: lim_{n→∞} (1 + 2/n)ⁿ',
    correctAnswer: 'e²',
    explanation: 'Sử dụng giới hạn nổi tiếng: lim (1 + a/n)ⁿ = eᵃ. Ở đây a = 2, nên kết quả là e².',
    reasoning: 'Đặt x = n/2, khi n→∞ thì x→∞. (1 + 2/n)ⁿ = [(1 + 1/x)ˣ]² → e².',
    whyCorrect: 'Áp dụng trực tiếp công thức lim (1 + a/n)ⁿ = eᵃ.',
    whyIncorrect: {},
    relatedConcepts: ['Giới hạn e', 'Chuỗi mũ', 'Biến đổi biến số'],
    pageRef: 22,
    sectionRef: '2.4',
    isExtended: false,
    tags: ['e', 'mũ', 'biến đổi'],
    createdAt: new Date(),
  },
  {
    id: '5',
    documentId: '1',
    lessonId: '1',
    type: 'multiple-choice',
    difficulty: 'recognition',
    bloomLevel: 'remember',
    question: 'Điều kiện Cauchy-Riemann cho hàm f(z) = u(x,y) + iv(x,y) holomorphic là:',
    options: [
      { id: 'a', text: '∂u/∂x = ∂v/∂y và ∂u/∂y = ∂v/∂x', isCorrect: false },
      { id: 'b', text: '∂u/∂x = ∂v/∂y và ∂u/∂y = -∂v/∂x', isCorrect: true },
      { id: 'c', text: '∂u/∂x = -∂v/∂y và ∂u/∂y = ∂v/∂x', isCorrect: false },
      { id: 'd', text: '∂u/∂x = -∂v/∂y và ∂u/∂y = -∂v/∂x', isCorrect: false },
    ],
    correctAnswer: 'b',
    explanation: 'Điều kiện Cauchy-Riemann: ∂u/∂x = ∂v/∂y, ∂u/∂y = -∂v/∂x. Đây là điều kiện cần để f khả vi phức.',
    reasoning: "Dẫn xuất từ định nghĩa đạo hàm phức: f'(z) = lim_{h→0} (f(z+h)-f(z))/h với h tiến tới 0 theo hướng thực và ảo.",
    whyCorrect: 'Đây là dạng chuẩn của điều kiện Cauchy-Riemann.',
    whyIncorrect: {
      a: 'Dấu sai cho điều kiện thứ hai.',
      c: 'Dấu sai cho điều kiện thứ nhất.',
      d: 'Dấu sai cho cả hai điều kiện.',
    },
    relatedConcepts: ['Hàm holomorphic', 'Đạo hàm phức', 'Cauchy-Riemann'],
    pageRef: 30,
    sectionRef: '3.1',
    isExtended: false,
    tags: ['Cauchy-Riemann', 'holomorphic', 'khả vi'],
    createdAt: new Date(),
  },
];

const mockSessions = [
  { id: '1', date: '2024-01-20', score: 80, correct: 4, total: 5, time: 15, mode: 'practice' },
  { id: '2', date: '2024-01-18', score: 60, correct: 3, total: 5, time: 20, mode: 'quiz' },
  { id: '3', date: '2024-01-15', score: 100, correct: 5, total: 5, time: 12, mode: 'practice' },
  { id: '4', date: '2024-01-12', score: 40, correct: 2, total: 5, time: 25, mode: 'exam' },
];

export function PracticeContent() {
  const searchParams = useSearchParams();
  const docId = searchParams.get('doc');
  const { currentSession, setCurrentSession, sessions, setSessions, questionIndex, setQuestionIndex, answerQuestion } = usePracticeStore();
  const { currentDocument } = useDocumentStore();

  const [mode, setMode] = useState<'practice' | 'quiz' | 'exam' | 'spaced-repetition'>('practice');
  const [showResult, setShowResult] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const questions = currentSession?.questions || mockQuestions;
  const currentQuestion = questions[questionIndex];
  const progress = questions.length > 0 ? ((questionIndex + 1) / questions.length) * 100 : 0;
  const answeredCount = currentSession?.answers.length || 0;

  const startSession = (selectedMode: typeof mode) => {
    setMode(selectedMode);
    const newSession = {
      id: Date.now().toString(),
      userId: '1',
      documentId: docId || '1',
      questions: mockQuestions,
      answers: [],
      score: 0,
      startedAt: new Date(),
      mode: selectedMode,
    };
    setCurrentSession(newSession);
    setQuestionIndex(0);
    setShowResult(false);
    setShowExplanation(false);
    setSelectedAnswer(null);
    setSessionComplete(false);
  };

  const handleAnswer = (answer: string) => {
    if (showResult) return;
    const isCorrect = answer === currentQuestion.correctAnswer;
    setSelectedAnswer(answer);
    setShowResult(true);
    setShowExplanation(true);
    answerQuestion(currentQuestion.id, answer, isCorrect, 30);
  };

  const handleNext = () => {
    if (questionIndex < questions.length - 1) {
      setQuestionIndex(questionIndex + 1);
      setShowResult(false);
      setShowExplanation(false);
      setSelectedAnswer(null);
    } else {
      setSessionComplete(true);
    }
  };

  const handlePrev = () => {
    if (questionIndex > 0) {
      setQuestionIndex(questionIndex - 1);
      setShowResult(false);
      setShowExplanation(false);
      setSelectedAnswer(null);
    }
  };

  const getScore = () => {
    if (!currentSession) return 0;
    const correct = currentSession.answers.filter(a => a.isCorrect).length;
    return Math.round((correct / questions.length) * 100);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Practice Lab</h1>
          <p className="text-gray-600 dark:text-gray-400">Luyện tập và kiểm tra kiến thức từ tài liệu</p>
        </div>
        {!currentSession && (
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => startSession('practice')}>
              <Target className="w-4 h-4 mr-2" />
              Luyện tập
            </Button>
            <Button variant="outline" onClick={() => startSession('quiz')}>
              <Zap className="w-4 h-4 mr-2" />
              Kiểm tra nhanh
            </Button>
            <Button variant="outline" onClick={() => startSession('exam')}>
              <Flag className="w-4 h-4 mr-2" />
              Thi thử
            </Button>
            <Button onClick={() => startSession('spaced-repetition')}>
              <BookOpen className="w-4 h-4 mr-2" />
              Ôn tập ngắt quãng
            </Button>
          </div>
        )}
      </div>

      {/* Session Active */}
      {currentSession && !sessionComplete && (
        <div className="space-y-4">
          {/* Progress Bar */}
          <Card variant="outlined" padding="md">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <Badge variant={mode === 'exam' ? 'danger' : mode === 'quiz' ? 'warning' : 'primary'} size="md">
                  {mode === 'practice' ? 'Luyện tập' : mode === 'quiz' ? 'Kiểm tra' : mode === 'exam' ? 'Thi thử' : 'Ôn tập'}
                </Badge>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  Câu {questionIndex + 1} / {questions.length}
                </span>
              </div>
              <div className="flex items-center gap-4">
                <CircularProgress value={progress} size={40} strokeWidth={3} showLabel />
              </div>
            </div>
            <Progress value={progress} size="lg" variant="primary" showLabel />
          </Card>

          {/* Question Card */}
          <Card variant="elevated" padding="lg">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center',
                  currentQuestion.type === 'multiple-choice' && 'bg-blue-100 dark:bg-blue-900/30',
                  currentQuestion.type === 'true-false' && 'bg-green-100 dark:bg-green-900/30',
                  currentQuestion.type === 'fill-blank' && 'bg-purple-100 dark:bg-purple-900/30',
                  currentQuestion.type === 'calculation' && 'bg-orange-100 dark:bg-orange-900/30'
                )}>
                  <span className="text-lg">
                    {currentQuestion.type === 'multiple-choice' && '☐'}
                    {currentQuestion.type === 'true-false' && '✓✗'}
                    {currentQuestion.type === 'fill-blank' && '___'}
                    {currentQuestion.type === 'calculation' && '∑'}
                  </span>
                </div>
                <div>
                  <Badge variant="outline" size="sm" className={cn(
                    currentQuestion.difficulty === 'recognition' && 'success',
                    currentQuestion.difficulty === 'understanding' && 'primary',
                    currentQuestion.difficulty === 'application' && 'warning',
                    currentQuestion.difficulty === 'advanced' && 'danger'
                  )}>
                    {currentQuestion.difficulty}
                  </Badge>
                  <Badge variant="outline" size="sm" className="ml-2">
                    {currentQuestion.bloomLevel}
                  </Badge>
                </div>
              </div>
              {currentQuestion.isExtended && (
                <Badge variant="secondary" size="sm">Mở rộng</Badge>
              )}
            </div>

            <div className="prose prose-lg dark:prose-invert max-w-none mb-6">
              <MarkdownRenderer content={currentQuestion.question} />
            </div>

            {/* Options/Input */}
            <div className="space-y-3 mb-6">
              {currentQuestion.type === 'multiple-choice' && currentQuestion.options && (
                <div className="space-y-2">
                  {currentQuestion.options.map((opt: QuestionOption) => (
                    <button
                      key={opt.id}
                      onClick={() => handleAnswer(opt.id)}
                      disabled={showResult}
                      className={cn(
                        'w-full p-4 rounded-xl border-2 text-left transition-all',
                        'focus:outline-none focus:ring-2 focus:ring-primary-500',
                        showResult
                          ? opt.isCorrect
                            ? 'border-success-500 bg-success-50 dark:bg-success-900/20'
                            : opt.id === selectedAnswer
                            ? 'border-danger-500 bg-danger-50 dark:bg-danger-900/20'
                            : 'border-gray-200 dark:border-gray-700'
                          : 'border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700'
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-full border-2 flex items-center justify-center font-medium text-sm"
                          style={{ borderColor: showResult && opt.isCorrect ? '#22c55e' : showResult && opt.id === selectedAnswer && !opt.isCorrect ? '#ef4444' : '#e2e8f0' }}>
                          {showResult && opt.isCorrect ? <CheckCircle className="w-5 h-5 text-success-500" /> : showResult && opt.id === selectedAnswer && !opt.isCorrect ? <XCircle className="w-5 h-5 text-danger-500" /> : opt.id.toUpperCase()}
                        </span>
                        <span className="flex-1">{opt.text}</span>
                        {showResult && opt.isCorrect && <CheckCircle className="w-5 h-5 text-success-500" />}
                        {showResult && opt.id === selectedAnswer && !opt.isCorrect && <XCircle className="w-5 h-5 text-danger-500" />}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {currentQuestion.type === 'true-false' && currentQuestion.options && (
                <div className="grid grid-cols-2 gap-4">
                  {currentQuestion.options.map((opt: QuestionOption) => (
                    <button
                      key={opt.id}
                      onClick={() => handleAnswer(opt.id)}
                      disabled={showResult}
                      className={cn(
                        'p-6 rounded-xl border-2 text-center transition-all',
                        'focus:outline-none focus:ring-2 focus:ring-primary-500',
                        showResult
                          ? opt.isCorrect
                            ? 'border-success-500 bg-success-50 dark:bg-success-900/20'
                            : opt.id === selectedAnswer
                            ? 'border-danger-500 bg-danger-50 dark:bg-danger-900/20'
                            : 'border-gray-200 dark:border-gray-700'
                          : 'border-gray-200 dark:border-gray-700 hover:border-primary-300 dark:hover:border-primary-700'
                      )}
                    >
                      <span className="text-2xl font-bold">{opt.text === 'Đúng' ? '✓' : '✗'}</span>
                      <p className="text-sm mt-1">{opt.text}</p>
                      {showResult && opt.isCorrect && <CheckCircle className="w-5 h-5 text-success-500 mx-auto mt-2" />}
                      {showResult && opt.id === selectedAnswer && !opt.isCorrect && <XCircle className="w-5 h-5 text-danger-500 mx-auto mt-2" />}
                    </button>
                  ))}
                </div>
              )}

              {currentQuestion.type === 'fill-blank' && (
                <div className="p-4 rounded-xl border-2 border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                  <p className="text-gray-600 dark:text-gray-400 mb-2">Điền từ/ký tự còn thiếu:</p>
                  <MarkdownRenderer content={currentQuestion.question} />
                  <input
                    type="text"
                    placeholder="Nhập đáp án..."
                    className="w-full mt-2 p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    onKeyDown={(e) => e.key === 'Enter' && handleAnswer(e.currentTarget.value)}
                    disabled={showResult}
                  />
                </div>
              )}

              {currentQuestion.type === 'calculation' && (
                <div className="p-4 rounded-xl border-2 border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800">
                  <p className="text-gray-600 dark:text-gray-400 mb-2">Nhập kết quả tính toán:</p>
                  <input
                    type="text"
                    placeholder="Ví dụ: e^2, 3, 1/2..."
                    className="w-full p-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-primary-500 font-mono"
                    onKeyDown={(e) => e.key === 'Enter' && handleAnswer(e.currentTarget.value)}
                    disabled={showResult}
                  />
                </div>
              )}
            </div>

            {/* Explanation */}
            {showExplanation && (
              <div className={cn('p-4 rounded-xl animate-slide-up',
                selectedAnswer === currentQuestion.correctAnswer
                  ? 'bg-success-50 dark:bg-success-900/20 border border-success-200 dark:border-success-800'
                  : 'bg-danger-50 dark:bg-danger-900/20 border border-danger-200 dark:border-danger-800'
              )}>
                <div className="flex items-start gap-3">
                  <div className={cn('w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0',
                    selectedAnswer === currentQuestion.correctAnswer ? 'bg-success-500' : 'bg-danger-500'
                  )}>
                    {selectedAnswer === currentQuestion.correctAnswer ? <CheckCircle className="w-5 h-5 text-white" /> : <XCircle className="w-5 h-5 text-white" />}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium mb-2">
                      {selectedAnswer === currentQuestion.correctAnswer ? 'Chính xác!' : 'Chưa chính xác'}
                    </p>
                    <MarkdownRenderer content={currentQuestion.explanation} />
                    {currentQuestion.reasoning && (
                      <div className="mt-3 p-3 rounded-lg bg-white/50 dark:bg-gray-800/50 border-l-4 border-primary-500">
                        <p className="font-medium text-primary-700 dark:text-primary-300 mb-1">💡 Tư duy giải:</p>
                        <MarkdownRenderer content={currentQuestion.reasoning} />
                      </div>
                    )}
                    {selectedAnswer !== currentQuestion.correctAnswer && selectedAnswer && currentQuestion.whyIncorrect[selectedAnswer] && (
                      <div className="mt-3 p-3 rounded-lg bg-white/50 dark:bg-gray-800/50 border-l-4 border-danger-500">
                        <p className="font-medium text-danger-700 dark:text-danger-300 mb-1">❌ Tại sao đáp án này sai:</p>
                        <MarkdownRenderer content={currentQuestion.whyIncorrect[selectedAnswer]} />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
              <Button variant="outline" onClick={handlePrev} disabled={questionIndex === 0}>
                <ChevronLeft className="w-4 h-4 mr-2" />
                Câu trước
              </Button>
              <div className="flex-1 text-center text-sm text-gray-500 dark:text-gray-400">
                {showResult ? (
                  <span className={cn('font-medium', selectedAnswer === currentQuestion.correctAnswer ? 'text-success-600' : 'text-danger-600')}>
                    {selectedAnswer === currentQuestion.correctAnswer ? '✓ Đúng' : '✗ Sai'}
                  </span>
                ) : 'Chọn đáp án để xem kết quả'}
              </div>
              <Button onClick={handleNext} disabled={!showResult}>
                {questionIndex === questions.length - 1 ? 'Hoàn thành' : 'Câu sau'}
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Session Complete */}
      {sessionComplete && (
        <Card variant="elevated" padding="lg" className="animate-scale-in">
          <div className="text-center mb-8">
            <CircularProgress value={getScore()} size={120} strokeWidth={8} variant={getScore() >= 70 ? 'success' : getScore() >= 50 ? 'warning' : 'danger'} showLabel />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mt-4">
              {getScore() >= 70 ? 'Xuất sắc!' : getScore() >= 50 ? 'Khá tốt!' : 'Cần cố gắng thêm'}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 mt-2">Điểm của bạn: {getScore()}%</p>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="text-center p-4 rounded-xl bg-success-50 dark:bg-success-900/20">
              <p className="text-3xl font-bold text-success-600">{currentSession?.answers.filter(a => a.isCorrect).length ?? 0}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Đúng</p>
            </div>
            <div className="text-center p-4 rounded-xl bg-danger-50 dark:bg-danger-900/20">
              <p className="text-3xl font-bold text-danger-600">{questions.length - (currentSession?.answers.filter(a => a.isCorrect).length ?? 0)}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Sai</p>
            </div>
            <div className="text-center p-4 rounded-xl bg-primary-50 dark:bg-primary-900/20">
              <p className="text-3xl font-bold text-primary-600">{formatDuration(currentSession?.answers.reduce((a, b) => a + b.timeSpent, 0) ?? 0)}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">Thời gian</p>
            </div>
          </div>

          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={() => { setCurrentSession(null); setSessionComplete(false); }}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Làm lại
            </Button>
            <Button onClick={() => setShowHistory(true)}>
              <BookOpen className="w-4 h-4 mr-2" />
              Xem lịch sử
            </Button>
          </div>
        </Card>
      )}

      {/* History */}
      {!currentSession && !sessionComplete && (
        <Card variant="elevated" padding="lg">
          <CardHeader>
            <CardTitle>
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary-600" />
                Lịch sử luyện tập
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {mockSessions.length === 0 ? (
              <div className="text-center py-12">
                <BookOpen className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
                <p className="text-gray-600 dark:text-gray-400">Chưa có lịch sử luyện tập. Hãy bắt đầu ngay!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {mockSessions.map((session) => (
                  <div key={session.id} className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center',
                          session.mode === 'exam' && 'bg-danger-100 dark:bg-danger-900/30',
                          session.mode === 'quiz' && 'bg-warning-100 dark:bg-warning-900/30',
                          session.mode === 'practice' && 'bg-primary-100 dark:bg-primary-900/30',
                          session.mode === 'spaced-repetition' && 'bg-green-100 dark:bg-green-900/30'
                        )}>
                          <span className="text-xl">
                            {session.mode === 'exam' && <Flag className="w-6 h-6" />}
                            {session.mode === 'quiz' && <Zap className="w-6 h-6" />}
                            {session.mode === 'practice' && <Target className="w-6 h-6" />}
                            {session.mode === 'spaced-repetition' && <BookOpen className="w-6 h-6" />}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white capitalize">{session.mode}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">{formatRelativeTime(session.date)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <CircularProgress value={session.score} size={50} strokeWidth={4} variant={session.score >= 70 ? 'success' : session.score >= 50 ? 'warning' : 'danger'} />
                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{session.correct}/{session.total} đúng • {formatDuration(session.time)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}