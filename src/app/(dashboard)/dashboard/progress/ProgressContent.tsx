'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
  BarChart3,
  Target,
  TrendingUp,
  Clock,
  Flame,
  AlertTriangle,
  Lightbulb,
  Award,
  BookOpen,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Progress } from '@/components/ui/Progress';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import { useProgressStore } from '@/lib/progress-store';

interface AnalyticsData {
  overview: {
    totalStudyTime: number;
    sessionsCount: number;
    averageScore: number;
    streakDays: number;
    lastStudyDate: string | null;
  };
  mastery: Array<{ topic: string; level: number; status: string }>;
  studyTime: Array<{ date: string; minutes: number }>;
  performance: Array<{ topic: string; correct: number; total: number }>;
  weakAreas: Array<{ topic: string; mastery: number; questionsAttempted: number }>;
  recommendations: Array<{ type: string; title: string; description: string; priority: string }>;
  heatmap: Array<{ date: string; count: number }>;
}

export function ProgressContent() {
  const { data: session } = useSession();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const { refreshProgress } = useProgressStore();

  useEffect(() => {
    if (session?.user) {
      fetchAnalytics();
      refreshProgress();
    }
  }, [session, refreshProgress]);

  const fetchAnalytics = async () => {
    try {
      const res = await fetch('/api/progress/analytics?action=overview');
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setAnalytics(data);
        }
      }
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTabData = async (action: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/progress/analytics?action=${action}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setAnalytics(prev => prev ? { ...prev, ...data } : data);
        }
      }
    } catch (error) {
      console.error(`Failed to fetch ${action}:`, error);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    if (tab !== 'overview') {
      fetchTabData(tab);
    }
  };

  if (loading && !analytics) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Tiến độ học tập</h1>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="animate-pulse">
              <CardContent className="pt-6">
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2" />
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return h > 0 ? `${h} giờ ${m} phút` : `${m} phút`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'MASTERED': return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'NEEDS_REVIEW': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-400';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      case 'medium': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400';
      default: return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Tiến độ học tập</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Theo dõi mastery, streak và các lĩnh vực cần cải thiện
          </p>
        </div>
        <Button variant="outline" onClick={fetchAnalytics} disabled={loading}>
          <TrendingUp className="w-4 h-4 mr-2" /> Làm mới
        </Button>
      </div>

      {/* Overview Stats */}
      {analytics && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Tổng thời gian học</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                    {formatTime(analytics.overview.totalStudyTime)}
                  </p>
                </div>
                <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
                  <Clock className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Số phiên học</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                    {analytics.overview.sessionsCount}
                  </p>
                </div>
                <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-xl">
                  <BookOpen className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Điểm trung bình</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                    {analytics.overview.averageScore.toFixed(1)}%
                  </p>
                </div>
                <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
                  <Target className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Streak ngày</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                    {analytics.overview.streakDays} 🔥
                  </p>
                </div>
                <div className="p-3 bg-orange-100 dark:bg-orange-900/30 rounded-xl">
                  <Flame className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabs */}
      <Tabs defaultValue={activeTab} onChange={handleTabChange} className="space-y-4">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="overview">Tổng quan</TabsTrigger>
          <TabsTrigger value="mastery">Mastery</TabsTrigger>
          <TabsTrigger value="studyTime">Thời gian</TabsTrigger>
          <TabsTrigger value="performance">Hiệu suất</TabsTrigger>
          <TabsTrigger value="weakAreas">Yếu điểm</TabsTrigger>
          <TabsTrigger value="recommendations">Gợi ý</TabsTrigger>
          <TabsTrigger value="heatmap">Heatmap</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {analytics && (
            <>
              {/* Mastery Overview */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="w-5 h-5" /> Mastery theo chủ đề
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {analytics.mastery.map((item, i) => (
                      <div key={i} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="font-medium text-gray-700 dark:text-gray-300">{item.topic}</span>
                          <span className="text-gray-500 dark:text-gray-400">{item.level}%</span>
                        </div>
                        <Progress value={item.level} className="h-2" />
                        <Badge variant="outline" className={cn('text-xs', getStatusColor(item.status))}>
                          {item.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Study Time Chart (placeholder) */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="w-5 h-5" /> Thời gian học 7 ngày gần đây
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-48 flex items-end justify-between gap-2">
                    {analytics.studyTime.slice(-7).map((day, i) => (
                      <div key={i} className="flex-1 flex flex-col items-center gap-1">
                        <div
                          className="w-full bg-primary-500 rounded-t transition-all hover:bg-primary-600"
                          style={{ height: `${Math.max(20, (day.minutes / 60) * 150)}px` }}
                        />
                        <span className="text-xs text-gray-500 dark:text-gray-400">{day.date.split('T')[0].slice(5)}</span>
                        <span className="text-xs font-medium text-gray-900 dark:text-white">{day.minutes} phút</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        {/* Mastery Tab */}
        <TabsContent value="mastery" className="space-y-4">
          {analytics && (
            <Card>
              <CardContent>
                <div className="space-y-4">
                  {analytics.mastery.map((item, i) => (
                    <div key={i} className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900 dark:text-white">{item.topic}</h4>
                        <Badge variant="outline" className={cn(getStatusColor(item.status))}>
                          {item.status}
                        </Badge>
                      </div>
                      <Progress value={item.level} className="h-3 mb-2" />
                      <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400">
                        <span>Mastery: {item.level}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Study Time Tab */}
        <TabsContent value="studyTime" className="space-y-4">
          {analytics && (
            <Card>
              <CardContent>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {analytics.studyTime.slice().reverse().map((day, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                          <Clock className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{day.date.split('T')[0]}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-400">{day.minutes} phút học tập</p>
                        </div>
                      </div>
                      <Badge variant="secondary">{Math.round(day.minutes / 60 * 10) / 10} giờ</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Performance Tab */}
        <TabsContent value="performance" className="space-y-4">
          {analytics && (
            <Card>
              <CardContent>
                <div className="space-y-3">
                  {analytics.performance.map((item, i) => (
                    <div key={i} className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-gray-900 dark:text-white">{item.topic}</h4>
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {item.correct}/{item.total} ({(item.total > 0 ? (item.correct / item.total * 100).toFixed(0) : 0)}%)
                        </span>
                      </div>
                      <Progress
                        value={item.total > 0 ? (item.correct / item.total) * 100 : 0}
                        className="h-2"
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Weak Areas Tab */}
        <TabsContent value="weakAreas" className="space-y-4">
          {analytics && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-600" /> Các lĩnh vực cần cải thiện
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics.weakAreas.length === 0 ? (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                      <Lightbulb className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>Không có lĩnh vực yếu nào được phát hiện. Tiếp tục duy trì!</p>
                    </div>
                  ) : (
                    analytics.weakAreas.map((item, i) => (
                      <div key={i} className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900 dark:text-white">{item.topic}</h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                              Mastery: {item.mastery}% • {item.questionsAttempted} câu hỏi đã thử
                            </p>
                          </div>
                          <Badge variant="outline" className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
                            Cần ôn tập
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Recommendations Tab */}
        <TabsContent value="recommendations" className="space-y-4">
          {analytics && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-yellow-600" /> Gợi ý học tập
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {analytics.recommendations.length === 0 ? (
                    <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                      <Award className="w-12 h-12 mx-auto mb-2 opacity-50" />
                      <p>Không có gợi ý tại thời điểm này.</p>
                    </div>
                  ) : (
                    analytics.recommendations.map((rec, i) => (
                      <div key={i} className="p-4 bg-gray-50 dark:bg-gray-800/50 border-l-4 border-primary-500 rounded-r-xl">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <h4 className="font-medium text-gray-900 dark:text-white">{rec.title}</h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{rec.description}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">Loại: {rec.type}</p>
                          </div>
                          <Badge variant="outline" className={cn(getPriorityColor(rec.priority))}>
                            {rec.priority === 'high' ? 'Cao' : rec.priority === 'medium' ? 'Trung bình' : 'Thấp'}
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Heatmap Tab */}
        <TabsContent value="heatmap" className="space-y-4">
          {analytics && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" /> Hoạt động học tập
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-1 justify-center max-h-96 overflow-y-auto">
                  {analytics.heatmap.map((day, i) => {
                    const intensity = day.count > 3 ? 4 : day.count > 1 ? 3 : day.count > 0 ? 2 : 1;
                    const colors = [
                      'bg-gray-100 dark:bg-gray-800',
                      'bg-green-200 dark:bg-green-900/30',
                      'bg-green-400 dark:bg-green-700',
                      'bg-green-600 dark:bg-green-500',
                      'bg-green-800 dark:bg-green-400',
                    ];
                    return (
                      <div
                        key={i}
                        className={cn(
                          'w-3 h-3 rounded-sm transition-colors',
                          colors[intensity],
                          day.count > 0 && 'cursor-pointer hover:scale-110'
                        )}
                        title={`${day.date.split('T')[0]}: ${day.count} phiên`}
                      />
                    );
                  })}
                </div>
                <div className="flex items-center justify-center gap-4 mt-4 text-sm text-gray-500 dark:text-gray-400">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-sm bg-gray-100 dark:bg-gray-800" />
                    <span>0</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-sm bg-green-200 dark:bg-green-900/30" />
                    <span>1-2</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-sm bg-green-400 dark:bg-green-700" />
                    <span>3-4</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-sm bg-green-600 dark:bg-green-500" />
                    <span>5+</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}