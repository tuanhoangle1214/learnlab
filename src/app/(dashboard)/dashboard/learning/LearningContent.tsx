'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, BookOpen, Target, Zap, Eye, Brain, AlertTriangle, CheckCircle, ArrowLeft, ArrowRight, Settings, Layers, LucideIcon } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Progress, StepProgress } from '@/components/ui/Progress';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/Tabs';
import { Dropdown } from '@/components/ui/Dropdown';
import { Modal } from '@/components/ui/Modal';
import { useLearningStore, useDocumentStore, useUIStore } from '@/lib/store';
import type { LessonSectionType } from '@/types';
import { cn, formatDuration } from '@/lib/utils';
import { MarkdownRenderer } from '@/components/learning/MarkdownRenderer';
import { FormulaRenderer } from '@/components/learning/FormulaRenderer';

// Custom scrollbar styles for TOC sidebar (dark theme)
const tocScrollbarStyles = `
  .toc-scrollbar::-webkit-scrollbar { width: 6px; }
  .toc-scrollbar::-webkit-scrollbar-track { background: transparent; }
  .toc-scrollbar::-webkit-scrollbar-thumb {
    background: #4b5563;
    border-radius: 3px;
    border: 2px solid transparent;
    background-clip: content-box;
  }
  .toc-scrollbar::-webkit-scrollbar-thumb:hover { background: #6b7280; }
  .toc-scrollbar { scrollbar-width: thin; scrollbar-color: #4b5563 transparent; }
`;

const mockLesson = {
  id: '1',
  documentId: '1',
  topicId: '1',
  title: 'Giới hạn của chuỗi số - Định nghĩa ε-N',
  objectives: [
    { id: '1', description: 'Hiểu định nghĩa ε-N của giới hạn chuỗi', bloomLevel: 'understand' as const },
    { id: '2', description: 'Áp dụng định nghĩa để chứng minh giới hạn chuỗi đơn giản', bloomLevel: 'apply' as const },
    { id: '3', description: 'Phân biệt chuỗi hội tụ và phân kỳ', bloomLevel: 'analyze' as const },
  ],
  prerequisites: ['Chuỗi số', 'Bất đẳng thức giá trị tuyệt đối', 'Logic toán học cơ bản'],
  sections: [
    {
      id: '1',
      type: 'objectives' as LessonSectionType,
      title: 'Mục tiêu học tập',
      content: 'Sau bài học này, bạn sẽ có thể:\n- Nêu được định nghĩa chính xác của giới hạn chuỗi số (ε-N)\n- Chứng minh giới hạn của các chuỗi số đơn giản\n- Nhận biết các chuỗi không hội tụ',
      order: 1,
      estimatedTime: 5,
    },
    {
      id: '2',
      type: 'prerequisites' as LessonSectionType,
      title: 'Kiến thức tiên quyết',
      content: 'Trước khi học bài này, bạn cần nắm vững:\n- Khái niệm chuỗi số: aₙ = f(n) với n ∈ ℕ\n- Giá trị tuyệt đối và các bất đẳng thức cơ bản\n- Ký hiệu logic: ∀ (với mọi), ∃ (tồn tại)',
      order: 2,
      estimatedTime: 5,
    },
    {
      id: '3',
      type: 'concept' as LessonSectionType,
      title: 'Khái niệm cốt lõi: Định nghĩa ε-N',
      content: 'Một chuỗi số (aₙ) có giới hạn L (ký hiệu: lim aₙ = L) khi và chỉ khi:\n\n∀ε > 0, ∃N ∈ ℕ: ∀n > N ⇒ |aₙ - L| < ε\n\n**Giải thích trực quan:**\n- ε (epsilon) đại diện cho độ chính xác mong muốn (khoảng cách cho phép từ L)\n- N là ngưỡng chỉ số: từ số hạng thứ N+1 trở đi, mọi số hạng đều nằm trong khoảng (L-ε, L+ε)\n- Điều kiện này phải đúng với **mọi** ε > 0, không chỉ một vài giá trị cụ thể',
      order: 3,
      estimatedTime: 15,
      formulas: ['|aₙ - L| < ε', '∀ε > 0, ∃N ∈ ℕ: ∀n > N'],
      visualizations: [
        {
          id: 'viz-1',
          type: 'animation',
          title: 'Minh họa ε-N',
          description: 'Hoạt ảnh minh họa khái niệm epsilon-N',
          config: { animationType: 'epsilon-n' },
        },
      ],
    },
    {
      id: '4',
      type: 'essence' as LessonSectionType,
      title: 'Bản chất của định nghĩa',
      content: 'Định nghĩa ε-N cho thấy bản chất hội tụ:\n\n1. **Tính tùy ý của ε**: Dù ε nhỏ đến đâu, ta vẫn tìm được N\n2. **Sự tồn tại của N**: N phụ thuộc vào ε (ký hiệu N(ε))\n3. **Tính vĩnh viễn**: Từ N trở đi, **mọi** số hạng đều thỏa mãn\n\nĐây khác với định nghĩa limit của hàm số ở chỗ biến số rời rạc (n ∈ ℕ).',
      order: 4,
      estimatedTime: 10,
    },
    {
      id: '5',
      type: 'formulas' as LessonSectionType,
      title: 'Các công thức và quy tắc quan trọng',
      content: 'Các quy tắc tính giới hạn chuỗi:\n- lim (aₙ ± bₙ) = lim aₙ ± lim bₙ\n- lim (aₙ · bₙ) = lim aₙ · lim bₙ\n- lim (aₙ / bₙ) = lim aₙ / lim bₙ (nếu lim bₙ ≠ 0)\n- Nếu aₙ ≤ bₙ và cả hai đều hội tụ thì lim aₙ ≤ lim bₙ',
      order: 5,
      estimatedTime: 10,
      formulas: [
        'lim (aₙ + bₙ) = lim aₙ + lim bₙ',
        'lim (aₙ · bₙ) = lim aₙ · lim bₙ',
        'lim (c · aₙ) = c · lim aₙ',
      ],
    },
    {
      id: '6',
      type: 'basic-example' as LessonSectionType,
      title: 'Ví dụ cơ bản',
      content: '**Ví dụ 1:** Chứng minh lim (1/n) = 0\n\nCho ε > 0 tùy ý. Cần tìm N sao cho ∀n > N: |1/n - 0| < ε\n⇔ 1/n < ε ⇔ n > 1/ε\nChọn N = ⌈1/ε⌉. Khi n > N: 1/n < 1/N ≤ ε ✓\n\n**Ví dụ 2:** Chứng minh lim ((2n+1)/(3n+2)) = 2/3\n\n|(2n+1)/(3n+2) - 2/3| = |(6n+3-6n-4)/(3(3n+2))| = 1/(3(3n+2)) < 1/9n\nCho ε > 0, chọn N = ⌈1/(9ε)⌉. Khi n > N: 1/(9n) < ε ✓',
      order: 6,
      estimatedTime: 15,
    },
    {
      id: '7',
      type: 'application-example' as LessonSectionType,
      title: 'Ví dụ ứng dụng',
      content: '**Bài tập:** Xét hội tụ của chuỗi aₙ = (n² + 3n + 1)/(2n² - n + 5)\n\n**Giải:**\nChia tử và mẫu cho n²:\naₙ = (1 + 3/n + 1/n²) / (2 - 1/n + 5/n²)\nKhi n → ∞: 3/n, 1/n², 1/n, 5/n² → 0\nVậy lim aₙ = 1/2\n\n**Chứng minh chính thức bằng ε-N:**\n|aₙ - 1/2| = |(n²+3n+1)/(2n²-n+5) - 1/2| = |(2n²+6n+2 - 2n²+n-5)/(2(2n²-n+5))| = |7n-3|/(2(2n²-n+5)) < 7n/(4n²) = 7/(4n)\nCho ε > 0, chọn N > 7/(4ε). Khi n > N: 7/(4n) < ε ✓',
      order: 7,
      estimatedTime: 15,
    },
    {
      id: '8',
      type: 'common-mistakes' as LessonSectionType,
      title: 'Lỗi thường gặp',
      content: '1. **Chọn N không phụ thuộc vào ε**: N phải là hàm của ε, không phải hằng số\n2. **Chỉ kiểm tra một vài giá trị ε**: Phải đúng với **mọi** ε > 0\n3. **Nhầm lẫn N và n**: N là ngưỡng, n là chỉ số biến đổi\n4. **Quên giá trị tuyệt đối**: |aₙ - L| < ε khác aₙ - L < ε',
      order: 8,
      estimatedTime: 5,
    },
    {
      id: '9',
      type: 'summary' as LessonSectionType,
      title: 'Tóm tắt',
      content: '- Giới hạn chuỗi được định nghĩa chính xác bằng ngôn ngữ ε-N\n- ε đại diện cho độ chính xác, N là ngưỡng chỉ số\n- Để chứng minh lim aₙ = L: ∀ε > 0, tìm N(ε) sao cho ∀n > N: |aₙ - L| < ε\n- Các quy tắc đại số giới hạn cho phép tính toán nhanh mà không cần ε-N mỗi lần',
      order: 9,
      estimatedTime: 5,
    },
  ],
  mode: 'deep' as const,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const sectionIcons: Record<LessonSectionType, LucideIcon> = {
  objectives: Target,
  prerequisites: BookOpen,
  concept: Brain,
  essence: Zap,
  formulas: Settings,
  illustration: Eye,
  'basic-example': CheckCircle,
  'application-example': AlertTriangle,
  'common-mistakes': AlertTriangle,
  summary: Target,
};

const sectionColors: Record<LessonSectionType, string> = {
  objectives: 'bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400',
  prerequisites: 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400',
  concept: 'bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400',
  essence: 'bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400',
  formulas: 'bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-400',
  illustration: 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-600 dark:text-cyan-400',
  'basic-example': 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400',
  'application-example': 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400',
  'common-mistakes': 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400',
  summary: 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400',
};

const sectionLabels: Record<LessonSectionType, string> = {
  objectives: 'Mục tiêu',
  prerequisites: 'Tiên quyết',
  concept: 'Khái niệm',
  essence: 'Bản chất',
  formulas: 'Công thức',
  illustration: 'Minh họa',
  'basic-example': 'Ví dụ cơ bản',
  'application-example': 'Ví dụ ứng dụng',
  'common-mistakes': 'Lỗi thường gặp',
  summary: 'Tóm tắt',
};

export function LearningContent() {
  const searchParams = useSearchParams();
  const docId = searchParams.get('doc');
  const { currentLesson, setCurrentLesson, lessons, setLessons, learningMode, setLearningMode } = useLearningStore();
  const { currentDocument } = useDocumentStore();
  const { theme } = useUIStore();

  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [showTOC, setShowTOC] = useState(false);
  const [completedSections, setCompletedSections] = useState<Set<number>>(new Set());

  // Inject custom scrollbar styles for TOC sidebar
  useEffect(() => {
    const styleId = 'toc-scrollbar-styles';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = tocScrollbarStyles;
      document.head.appendChild(style);
    }
    return () => {
      const style = document.getElementById(styleId);
      if (style) style.remove();
    };
  }, []);

  const lesson = currentLesson || mockLesson;
  const currentSection = lesson.sections[currentSectionIndex];
  const totalSections = lesson.sections.length;
  const progress = ((currentSectionIndex + 1) / totalSections) * 100;
  const totalTime = lesson.sections.reduce((sum, s) => sum + s.estimatedTime, 0);

  const handleNext = () => {
    if (currentSectionIndex < totalSections - 1) {
      setCompletedSections(prev => new Set(Array.from(prev).concat(currentSectionIndex)));
      setCurrentSectionIndex(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentSectionIndex > 0) {
      setCurrentSectionIndex(prev => prev - 1);
    }
  };

  const handleSectionClick = (index: number) => {
    setCurrentSectionIndex(index);
    setShowTOC(false);
  };

  const markComplete = () => {
    setCompletedSections(prev => new Set(Array.from(prev).concat(currentSectionIndex)));
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] bg-gray-50 dark:bg-gray-950">
      {/* Sidebar - Table of Contents */}
      <aside className={cn(
        'w-72 lg:w-80 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 flex flex-col hidden lg:flex',
        !showTOC && 'translate-x-full'
      )}>
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between flex-shrink-0">
          <h3 className="font-semibold text-gray-900 dark:text-white">Mục lục bài học</h3>
          <Button variant="ghost" size="icon" onClick={() => setShowTOC(false)} className="lg:hidden">
            <ChevronLeft className="w-5 h-5" />
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2 toc-scrollbar">
          {lesson.sections.map((section, index) => {
            const isActive = index === currentSectionIndex;
            const isCompleted = completedSections.has(index);
            const Icon = sectionIcons[section.type];
            return (
              <button
                key={section.id}
                onClick={() => handleSectionClick(index)}
                className={cn(
                  'w-full text-left p-3 rounded-xl transition-all',
                  'flex items-center gap-3',
                  isActive
                    ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400'
                    : isCompleted
                    ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-900/30'
                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                )}
              >
                <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0', sectionColors[section.type])}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{section.title}</p>
                  <p className="text-xs opacity-70">{sectionLabels[section.type]} • {section.estimatedTime} phút</p>
                </div>
                {isCompleted && <CheckCircle className="w-5 h-5 text-green-500" />}
                {isActive && !isCompleted && <div className="w-2 h-2 rounded-full bg-primary-500 animate-pulse" />}
              </button>
            );
          })}
        </div>
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <Progress value={progress} size="md" showLabel variant="primary" />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 text-center">
            {currentSectionIndex + 1} / {totalSections} phần • Tổng: {formatDuration(totalTime)}
          </p>
        </div>
      </aside>

      {/* Mobile TOC Toggle */}
      <button
        className="lg:hidden fixed bottom-6 left-6 z-50 p-3 rounded-full bg-primary-600 text-white shadow-lg"
        onClick={() => setShowTOC(true)}
        aria-label="Mở mục lục"
      >
        <Layers className="w-6 h-6" />
      </button>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 bg-white/50 dark:bg-gray-900/50 backdrop-blur flex-shrink-0">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={handlePrev} disabled={currentSectionIndex === 0} className="lg:hidden">
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <div>
              <p className="text-sm text-gray-500 dark:text-gray-400">Bài học</p>
              <h1 className="font-semibold text-gray-900 dark:text-white truncate max-w-xs lg:max-w-md">{lesson.title}</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" size="sm" className={cn('hidden sm:inline-flex', sectionColors[currentSection.type])}>
              {sectionLabels[currentSection.type]}
            </Badge>
            <Button variant="ghost" size="icon" onClick={() => setShowTOC(true)} className="lg:hidden">
              <Layers className="w-5 h-5" />
            </Button>
          </div>
        </header>

        {/* Progress Bar */}
        <div className="px-4 py-2 border-b border-gray-200 dark:border-gray-700 bg-white/50 dark:bg-gray-900/50 backdrop-blur flex-shrink-0">
          <div className="flex items-center gap-4">
            <Progress value={progress} className="flex-1" size="md" variant="primary" />
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400 w-16 text-right">
              {Math.round(progress)}%
            </span>
          </div>
        </div>

        {/* Lesson Content */}
        <div className="flex-1 overflow-y-auto p-6 lg:p-8 min-h-0">
          <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
            {/* Section Header */}
            <div className="flex items-center gap-4 mb-6">
              <div className={cn('w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0', sectionColors[currentSection.type])}>
                {(() => {
                  const Icon = sectionIcons[currentSection.type];
                  return <Icon className="w-8 h-8" />;
                })()}
              </div>
              <div>
                <p className="text-sm font-medium" style={{ color: sectionColors[currentSection.type].split(' ')[0].replace('bg-', 'text-') }}>
                  {sectionLabels[currentSection.type]}
                </p>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{currentSection.title}</h2>
              </div>
            </div>

            {/* Content */}
            <div className="prose prose-lg dark:prose-invert max-w-none">
              <MarkdownRenderer content={currentSection.content} />
            </div>

            {/* Formulas */}
            {currentSection.formulas && currentSection.formulas.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                  <Settings className="w-5 h-5 text-primary-600" />
                  Công thức quan trọng
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {currentSection.formulas.map((formula, i) => (
                    <div key={i} className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                      <FormulaRenderer latex={formula} displayMode />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Visualizations */}
            {currentSection.visualizations && currentSection.visualizations.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                  <Eye className="w-5 h-5 text-primary-600" />
                  Trực quan hóa
                </h3>
                <div className="grid gap-4">
                  {currentSection.visualizations.map((viz, i) => (
                    <Card key={i} variant="outlined" padding="md" className="bg-gray-50 dark:bg-gray-800">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                          <Eye className="w-6 h-6 text-primary-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{viz.title}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">{viz.description}</p>
                        </div>
                        <Button variant="outline" size="sm" className="ml-auto">Mở</Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between pt-6 border-t border-gray-200 dark:border-gray-700">
              <Button variant="outline" onClick={handlePrev} disabled={currentSectionIndex === 0}>
                <ArrowLeft className="w-4 h-4 mr-2" />
                Phần trước
              </Button>
              <div className="flex-1 text-center">
                <StepProgress
                  steps={lesson.sections.map((s, i) => ({
                    label: sectionLabels[s.type],
                    completed: completedSections.has(i),
                    current: i === currentSectionIndex,
                  }))}
                />
              </div>
              <Button onClick={handleNext} disabled={currentSectionIndex === totalSections - 1}>
                {currentSectionIndex === totalSections - 1 ? 'Hoàn thành bài học' : 'Phần tiếp theo'}
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>

            {/* Complete Section Button */}
            {!completedSections.has(currentSectionIndex) && currentSectionIndex < totalSections - 1 && (
              <Button variant="outline" fullWidth onClick={markComplete} className="mt-4">
                <CheckCircle className="w-4 h-4 mr-2" />
                Đánh dấu hoàn thành phần này
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}