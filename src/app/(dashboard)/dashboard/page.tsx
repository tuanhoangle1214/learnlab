'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Clock, Target, TrendingUp, Plus, FolderOpen, ArrowRight, CheckCircle, AlertCircle, BarChart3, Brain, Zap } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Progress, CircularProgress, StepProgress } from '@/components/ui/Progress';
import { Avatar } from '@/components/ui/Avatar';
import { formatRelativeTime, formatDuration, cn, getInitials } from '@/lib/utils';
import { useAuthStore, useSubjectStore, useDocumentStore, useProgressStore, useLearningStore } from '@/lib/store';
import type { Subject, Document } from '@/types';

const mockSubjects = [
  { id: '1', name: 'Vật lý lượng tử', code: 'PHY301', color: 'bg-blue-500', icon: '⚛️', progress: 65, docs: 3 },
  { id: '2', name: 'Giải tích phức', code: 'MATH201', color: 'bg-purple-500', icon: '∫', progress: 40, docs: 2 },
  { id: '3', name: 'Điện từ học', code: 'PHY201', color: 'bg-green-500', icon: '🧲', progress: 80, docs: 4 },
  { id: '4', name: 'Cơ học lượng tử', code: 'PHY401', color: 'bg-orange-500', icon: 'Ψ', progress: 25, docs: 1 },
];

const mockRecentDocs = [
  { id: '1', title: 'Chuỗi và Thặng dư', subject: 'Giải tích phức', pages: 45, progress: 60, lastStudied: '2 giờ trước', status: 'in-progress' as const },
  { id: '2', title: 'Hàm giải tích', subject: 'Giải tích phức', pages: 38, progress: 100, lastStudied: '1 ngày trước', status: 'mastered' as const },
  { id: '3', title: 'Tích phân hàm biến phức', subject: 'Vật lý lượng tử', pages: 52, progress: 30, lastStudied: '3 ngày trước', status: 'in-progress' as const },
  { id: '4', title: 'Ứng dụng thặng dư', subject: 'Vật lý lượng tử', pages: 28, progress: 0, lastStudied: 'Chưa học', status: 'not-started' as const },
];

const mockRecommendations: Recommendation[] = [
  { id: '1', type: 'review', title: 'Ôn tập: Định lý Cauchy', reason: 'Bạn đã 1 tuần không ôn tập khái niệm này', priority: 'high', time: 15 },
  { id: '2', type: 'new-topic', title: 'Học mới: Chuỗi Taylor', reason: 'Kiến thức tiên quyết cho bài tiếp theo', priority: 'high', time: 25 },
  { id: '3', type: 'practice', title: 'Luyện tập: Tích phân đường', reason: 'Cần củng cố kỹ năng tính toán', priority: 'medium', time: 20 },
  { id: '4', type: 'visualize', title: 'Trực quan: Điện trường', reason: 'Giúp hiểu bản chất.Vector field', priority: 'medium', time: 10 },
];

const mockAchievements = [
  { id: '1', title: 'Người khởi đầu', desc: 'Hoàn thành bài học đầu tiên', icon: '🎓', earned: true },
  { id: '2', title: 'Tuần học tập', desc: 'Học liên tục 7 ngày', icon: '🔥', earned: true },
  { id: '3', title: 'Thành thạo 10 chủ đề', desc: 'Đạt 100% 10 chủ đề', icon: '🏆', earned: false },
  { id: '4', title: 'Visual Learner', desc: 'Sử dụng 5 mô phỏng', icon: '👁️', earned: false },
];

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { subjects, currentSubject } = useSubjectStore();
  const { documents } = useDocumentStore();
  const { progress } = useProgressStore();
  const { currentLesson } = useLearningStore();

  const [stats, setStats] = useState({
    topicsStudied: 24,
    totalStudyTime: 720,
    averageScore: 85,
    streakDays: 12,
  });

  const userSubjects = subjects.length > 0 ? subjects : mockSubjects;

// Transform subjects to SubjectCardProps (only for real Subject types, mock already has correct shape)
const transformedSubjects = subjects.length > 0
  ? subjects.map(subject => transformSubject(subject, documents))
  : (mockSubjects as SubjectCardProps[]);

  // Transform documents to match DocProgressProps
  const transformDoc = (doc: typeof documents[0]): DocProgressProps => {
    // Map document status to progress status
    let status: 'not-started' | 'in-progress' | 'mastered' = 'not-started';
    if (doc.status === 'processed') status = 'in-progress';

    return {
      id: doc.id,
      title: doc.title,
      subject: doc.subjectId ? '' : 'Chưa phân loại', // Will need to fetch subject name
      pages: doc.pageCount || 0,
      progress: 0, // Would need to calculate from user progress
      lastStudied: doc.updatedAt ? formatRelativeTime(doc.updatedAt) : 'Chưa học',
      status,
    };
  };

  const recentDocs = documents.length > 0
    ? documents.slice(0, 4).map(transformDoc)
    : mockRecentDocs;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
            Chào {user?.name?.split(' ')[0] || 'bạn'},
            <span className="text-primary-600 dark:text-primary-400">sẵn sàng học hôm nay?</span>
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Tiếp tục hành trình khám phá kiến thức từ nơi bạn dừng lại
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/dashboard/documents/new">
            <Button variant="outline">
              <Plus className="w-4 h-4 mr-2" />
              Thêm tài liệu
            </Button>
          </Link>
          <Link href="/dashboard/learning">
            <Button>
              Bắt đầu học
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={BookOpen}
          iconColor="text-blue-600 bg-blue-100 dark:bg-blue-900/30"
          value={stats.topicsStudied}
          label="Chủ đề đã học"
          trend="+3 tuần này"
          trendColor="text-success-600"
        />
        <StatCard
          icon={Clock}
          iconColor="text-green-600 bg-green-100 dark:bg-green-900/30"
          value={formatDuration(stats.totalStudyTime)}
          label="Tổng thời gian"
          trend="+2h hôm nay"
          trendColor="text-success-600"
        />
        <StatCard
          icon={Target}
          iconColor="text-purple-600 bg-purple-100 dark:bg-purple-900/30"
          value={`${stats.averageScore}%`}
          label="Điểm trung bình"
          trend="+2% so với tuần trước"
          trendColor="text-success-600"
        />
        <StatCard
          icon={TrendingUp}
          iconColor="text-orange-600 bg-orange-100 dark:bg-orange-900/30"
          value={stats.streakDays}
          label="Ngày liên tục"
          trend="Kỷ lục: 21 ngày"
          trendColor="text-warning-600"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Left Column - Continue Learning & Subjects */}
        <div className="lg:col-span-2 space-y-6">
          {/* Continue Learning */}
          <Card variant="elevated" padding="lg">
            <CardHeader>
              <CardTitle>
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-yellow-500" />
                  Tiếp tục học tập
                </div>
                <p className="text-sm">Chọn chủ đề để tiếp tục từ nơi dừng lại</p>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {recentDocs.length === 0 ? (
                <EmptyState
                  icon={FolderOpen}
                  title="Chưa có tài liệu nào"
                  description="Hãy tải lên tài liệu đầu tiên để bắt đầu"
                  action={
                    <Link href="/dashboard/documents/new">
                      <Button variant="primary">Tải lên tài liệu</Button>
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {recentDocs.map((doc) => (
                    <DocumentProgressCard key={doc.id} doc={doc} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* My Subjects */}
          <Card variant="elevated" padding="lg">
            <CardHeader>
              <CardTitle>
                <div className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-primary-600" />
                  Môn học của bạn
                </div>
                <p className="text-sm">{userSubjects.length} môn học đang theo dõi</p>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {transformedSubjects.map((subject) => (
                  <SubjectCard key={subject.id} subject={subject} isCurrent={currentSubject?.id === subject.id} />
                ))}
              </div>
              <div className="mt-4">
                <Link href="/dashboard/documents">
                  <Button variant="outline" fullWidth className="sm:w-auto">
                    Xem tất cả môn học
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Recommendations & Achievements */}
        <div className="space-y-6">
          {/* Smart Recommendations */}
          <Card variant="elevated" padding="lg">
            <CardHeader>
              <CardTitle>
                <div className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-purple-600" />
                  Đề xuất thông minh
                </div>
                <p className="text-sm">Dựa trên tiến độ và lỗ hổng kiến thức</p>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {mockRecommendations.map((rec) => (
                  <RecommendationCard key={rec.id} rec={rec} />
                ))}
              </div>
              <Button variant="ghost" fullWidth className="mt-2">
                Xem tất cả đề xuất
              </Button>
            </CardContent>
          </Card>

          {/* Achievements */}
          <Card variant="elevated" padding="lg">
            <CardHeader>
              <CardTitle>
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-orange-600" />
                  Thành tích
                </div>
                <p className="text-sm">{mockAchievements.filter(a => a.earned).length}/{mockAchievements.length} đã mở khóa</p>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {mockAchievements.map((achievement) => (
                  <AchievementCard key={achievement.id} achievement={achievement} />
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quick Stats Visualization */}
          <Card variant="elevated" padding="lg">
            <CardHeader>
              <CardTitle>
                <BarChart3 className="w-5 h-5 text-green-600" />
                Hoạt động 7 ngày gần đây
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ActivityChart />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, iconColor, value, label, trend, trendColor }: {
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  value: string | number;
  label: string;
  trend: string;
  trendColor: string;
}) {
  return (
    <Card variant="elevated" padding="md" className="relative overflow-hidden">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{label}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
          <p className={cn('text-xs mt-1', trendColor)}>{trend}</p>
        </div>
        <div className={cn('p-3 rounded-xl', iconColor)}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </Card>
  );
}

interface DocProgressProps {
  id: string;
  title: string;
  subject: string;
  pages: number;
  progress: number;
  lastStudied: string;
  status: 'not-started' | 'in-progress' | 'mastered';
}

function DocumentProgressCard({ doc }: { doc: DocProgressProps }) {
  const statusConfig = {
    'not-started': { label: 'Chưa học', color: 'text-gray-500 bg-gray-100 dark:bg-gray-800', icon: AlertCircle },
    'in-progress': { label: 'Đang học', color: 'text-primary-600 bg-primary-100 dark:bg-primary-900/30', icon: BookOpen },
    'mastered': { label: 'Đã nắm', color: 'text-success-600 bg-success-100 dark:bg-success-900/30', icon: CheckCircle },
  };

  const config = statusConfig[doc.status] || statusConfig['not-started'];

  return (
    <Link href={`/dashboard/learning?doc=${doc.id}`} className="block">
      <div className="group p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="font-medium text-gray-900 dark:text-white truncate">{doc.title}</h4>
              <Badge variant="outline" size="sm">{doc.subject}</Badge>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">{doc.pages} trang • {doc.lastStudied}</p>
            <Progress value={doc.progress} size="sm" showLabel variant="primary" />
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge variant={doc.status === 'mastered' ? 'success' : doc.status === 'in-progress' ? 'primary' : 'outline'} size="sm">
              <config.icon className="w-3 h-3 mr-1" />
              {config.label}
            </Badge>
          </div>
        </div>
      </div>
    </Link>
  );
}

interface SubjectCardProps {
  id: string;
  name: string;
  code: string;
  color: string;
  icon: string;
  progress: number;
  docs: number;
}

// Transform Subject to SubjectCardProps
function transformSubject(subject: Subject, documents: Document[]): SubjectCardProps {
  const subjectDocs = documents.filter((d: Document) => d.subjectId === subject.id);
  // Calculate progress based on documents' status (placeholder logic)
  const processedDocs = subjectDocs.filter((d: Document) => d.status === 'processed').length;
  const progress = subjectDocs.length > 0 ? Math.round((processedDocs / subjectDocs.length) * 100) : 0;

  return {
    id: subject.id,
    name: subject.name,
    code: subject.code,
    color: subject.color,
    icon: subject.icon,
    progress,
    docs: subjectDocs.length,
  };
}

function SubjectCard({ subject, isCurrent }: { subject: SubjectCardProps; isCurrent: boolean }) {
  return (
    <div className={cn(
      'p-5 rounded-xl border-2 transition-all relative overflow-hidden group',
      isCurrent
        ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
    )}>
      {isCurrent && (
        <div className="absolute top-0 right-0 w-24 h-24 bg-primary-500/10 rounded-full blur-2xl -translate-x-1/2 translate-y-1/2" />
      )}
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-3">
          <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center text-2xl', subject.color)}>
            {subject.icon}
          </div>
          {isCurrent && (
            <Badge variant="primary" size="sm">Đang học</Badge>
          )}
        </div>
        <h4 className="font-semibold text-gray-900 dark:text-white mb-1">{subject.name}</h4>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">{subject.code} • {subject.docs} tài liệu</p>
        <Progress value={subject.progress} showLabel variant="primary" />
      </div>
    </div>
  );
}

interface Recommendation {
  id: string;
  type: 'review' | 'new-topic' | 'practice' | 'visualize' | 'deepen';
  title: string;
  reason: string;
  priority: 'high' | 'medium' | 'low';
  time: number;
}

function RecommendationCard({ rec }: { rec: Recommendation }) {
  const typeConfig: Record<Recommendation['type'], { icon: string; color: string }> = {
    review: { icon: '🔄', color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30' },
    'new-topic': { icon: '📖', color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30' },
    practice: { icon: '📝', color: 'text-green-600 bg-green-100 dark:bg-green-900/30' },
    visualize: { icon: '👁️', color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30' },
    deepen: { icon: '🔬', color: 'text-pink-600 bg-pink-100 dark:bg-pink-900/30' },
  };

  const priorityConfig: Record<Recommendation['priority'], { label: string; color: string }> = {
    high: { label: 'Cao', color: 'text-danger-600 bg-danger-100 dark:bg-danger-900/30' },
    medium: { label: 'Trung bình', color: 'text-warning-600 bg-warning-100 dark:bg-warning-900/30' },
    low: { label: 'Thấp', color: 'text-gray-600 bg-gray-100 dark:bg-gray-800' },
  };

  const config = typeConfig[rec.type];
  const pConfig = priorityConfig[rec.priority];

  return (
    <Button variant="outline" className="w-full justify-start gap-4 p-4 text-left hover:bg-gray-50 dark:hover:bg-gray-800/50" onClick={() => {}}>
      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center text-xl', config.color)}>
        {config.icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <h4 className="font-medium text-gray-900 dark:text-white">{rec.title}</h4>
          <Badge variant="outline" size="sm" className={pConfig.color}>{pConfig.label}</Badge>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{rec.reason}</p>
        <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
          <span>⏱️ ~{rec.time} phút</span>
        </div>
      </div>
    </Button>
  );
}

function AchievementCard({ achievement }: { achievement: typeof mockAchievements[0] }) {
  return (
    <div className={cn(
      'flex items-center gap-4 p-3 rounded-xl transition-colors',
      achievement.earned
        ? 'bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 border border-yellow-200 dark:border-yellow-800'
        : 'bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 opacity-60'
    )}>
      <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center text-2xl', achievement.earned ? 'bg-white shadow' : 'bg-gray-200 dark:bg-gray-700')}>
        {achievement.icon}
      </div>
      <div className="flex-1">
        <h4 className={cn('font-medium', achievement.earned ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400')}>
          {achievement.title}
        </h4>
        <p className="text-sm text-gray-600 dark:text-gray-400">{achievement.desc}</p>
      </div>
      {achievement.earned && (
        <CheckCircle className="w-5 h-5 text-yellow-500" />
      )}
    </div>
  );
}

function ActivityChart() {
  const days = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const data = [45, 60, 30, 90, 75, 120, 50]; // minutes
  const max = Math.max(...data);

  return (
    <div className="h-32 flex items-end justify-between gap-2">
      {data.map((value, index) => (
        <div key={index} className="flex-1 flex flex-col items-center gap-2">
          <div
            className="w-full bg-primary-500 rounded-t transition-all duration-500 hover:bg-primary-600"
            style={{ height: `${(value / max) * 100}%`, minHeight: '4px' }}
            title={`${value} phút`}
          />
          <span className="text-xs text-gray-500 dark:text-gray-400">{days[index]}</span>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ icon: Icon, title, description, action }: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <div className="text-center py-12">
      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
        <Icon className="w-8 h-8 text-gray-400" />
      </div>
      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">{title}</h3>
      <p className="text-gray-600 dark:text-gray-400 mb-6">{description}</p>
      {action}
    </div>
  );
}